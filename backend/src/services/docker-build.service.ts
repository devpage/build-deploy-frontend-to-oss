import Docker from 'dockerode';
import { EventEmitter } from 'events';
import { logger } from '../utils/logger';

export interface BuildConfig {
  buildId: string;
  gitUrl: string;
  branch: string;
  buildCommand: string;
  distPath: string;
  packageManager: 'npm' | 'yarn' | 'pnpm';
  gitToken?: string;
}

export interface BuildResult {
  success: boolean;
  artifactPath?: string;
  error?: string;
  duration: number;
}

export class DockerBuildService extends EventEmitter {
  private docker: Docker;
  private readonly BASE_DIR = process.env.BUILD_BASE_DIR || '/tmp/vendor-engine';

  constructor() {
    super();
    this.docker = new Docker({
      socketPath: process.env.DOCKER_SOCKET_PATH || '/var/run/docker.sock',
    });
  }

  /**
   * 执行构建
   */
  async executeBuild(config: BuildConfig): Promise<BuildResult> {
    const { buildId, gitUrl, branch, buildCommand, distPath, packageManager, gitToken } = config;

    const startTime = Date.now();
    const buildDir = `${this.BASE_DIR}/builds/build-${buildId}`;
    const sourceDir = `${buildDir}/source`;
    const distDir = `${buildDir}/dist`;

    this.emit('log', `📦 开始构建 [ID: ${buildId}]`);
    this.emit('log', `📂 工作目录: ${buildDir}`);

    let container: Docker.Container | null = null;

    try {
      // 创建容器
      this.emit('log', '🐳 创建 Docker 容器...');

      container = await this.docker.createContainer({
        Image: 'node:18-alpine',
        name: `vendor-build-${buildId}`,
        WorkingDir: '/workspace',
        HostConfig: {
          Binds: [
            `${sourceDir}:/workspace`,
            `${distDir}:/dist`,
            `${this.BASE_DIR}/cache/npm:/cache/npm`,
            `${this.BASE_DIR}/cache/yarn:/cache/yarn`,
            `${this.BASE_DIR}/cache/pnpm-store:/cache/pnpm-store`,
            `${this.BASE_DIR}/config/.npmrc:/root/.npmrc:ro`,
            `${this.BASE_DIR}/config/.yarnrc:/root/.yarnrc:ro`,
            `${this.BASE_DIR}/config/.pnpmrc:/root/.pnpmrc:ro`,
          ],
          Memory: 2 * 1024 * 1024 * 1024, // 2GB
          NanoCpus: 2 * 1000000000, // 2 cores
        },
        Env: [
          'NODE_ENV=production',
          'NPM_CONFIG_CACHE=/cache/npm',
          'YARN_CACHE_FOLDER=/cache/yarn',
        ],
        Tty: true,
        AttachStdout: true,
        AttachStderr: true,
      });

      this.emit('log', `✅ 容器创建成功: ${container.id.substring(0, 12)}`);

      // 启动容器
      await container.start();
      this.emit('log', '🚀 容器已启动\n');

      // 安装 git
      await this.execCommand(container, ['apk', 'add', '--no-cache', 'git'], '📥 安装 Git');

      // 克隆代码
      const gitUrlWithToken = gitToken
        ? gitUrl.replace('http://', `http://oauth2:${gitToken}@`)
        : gitUrl;

      await this.execCommand(
        container,
        ['git', 'clone', '--depth', '1', '--branch', branch, gitUrlWithToken, '.'],
        '📥 克隆代码'
      );

      // 检测包管理器
      const detectedPM = packageManager || await this.detectPackageManager(container);
      this.emit('log', `📦 使用包管理器: ${detectedPM}\n`);

      // 安装依赖
      await this.installDependencies(container, detectedPM);

      // 执行构建（使用项目本地的 node_modules）
      await this.execCommand(container, ['sh', '-c', buildCommand], '🔨 执行构建');

      // 复制构建产物
      await this.execCommand(
        container,
        ['sh', '-c', `cp -r ${distPath}/* /dist/ || cp -r ${distPath}/. /dist/`],
        '📤 复制构建产物'
      );

      // 清理容器
      await container.stop();
      await container.remove();
      this.emit('log', '🧹 容器已清理');

      const duration = Math.floor((Date.now() - startTime) / 1000);
      this.emit('log', `\n✅ 构建完成！耗时: ${duration}秒`);
      this.emit('log', `📁 构建产物: ${distDir}`);

      return {
        success: true,
        artifactPath: distDir,
        duration,
      };

    } catch (error) {
      const duration = Math.floor((Date.now() - startTime) / 1000);
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.emit('log', `\n❌ 构建失败: ${errorMessage}`);

      // 清理失败的容器
      if (container) {
        try {
          await container.stop().catch(() => {});
          await container.remove().catch(() => {});
        } catch {}
      }

      return {
        success: false,
        error: errorMessage,
        duration,
      };
    }
  }

  /**
   * 在容器中执行命令
   */
  private async execCommand(
    container: Docker.Container,
    cmd: string[],
    stepName: string
  ): Promise<void> {
    this.emit('log', `▶️  ${stepName}`);
    this.emit('log', `$ ${cmd.join(' ')}`);

    const exec = await container.exec({
      Cmd: cmd,
      AttachStdout: true,
      AttachStderr: true,
    });

    const stream = await exec.start({ hijack: true, stdin: false });

    // 创建输出流来收集 stdout 和 stderr
    const { Writable } = require('stream');
    const stdout = new Writable({
      write: (chunk: Buffer, encoding: string, callback: Function) => {
        const log = chunk.toString('utf8').trim();
        if (log) {
          this.emit('log', log);
        }
        callback();
      }
    });

    const stderr = new Writable({
      write: (chunk: Buffer, encoding: string, callback: Function) => {
        const log = chunk.toString('utf8').trim();
        if (log) {
          this.emit('log', log);
        }
        callback();
      }
    });

    // 使用 Docker 的 demuxStream 来分离 stdout 和 stderr
    this.docker.modem.demuxStream(stream, stdout, stderr);

    return new Promise((resolve, reject) => {
      stream.on('end', async () => {
        try {
          const inspectData = await exec.inspect();
          if (inspectData.ExitCode === 0) {
            this.emit('log', `✅ ${stepName} 完成\n`);
            resolve();
          } else {
            reject(new Error(`${stepName} 失败，退出码: ${inspectData.ExitCode}`));
          }
        } catch (err) {
          reject(err);
        }
      });

      stream.on('error', reject);
    });
  }

  /**
   * 检测包管理器
   */
  private async detectPackageManager(container: Docker.Container): Promise<string> {
    const checks = [
      { file: 'pnpm-lock.yaml', manager: 'pnpm' },
      { file: 'yarn.lock', manager: 'yarn' },
      { file: 'package-lock.json', manager: 'npm' },
    ];

    for (const { file, manager } of checks) {
      try {
        const exec = await container.exec({
          Cmd: ['test', '-f', file],
          AttachStdout: false,
          AttachStderr: false,
        });
        await exec.start({ hijack: false });
        const inspectData = await exec.inspect();

        if (inspectData.ExitCode === 0) {
          return manager;
        }
      } catch {}
    }

    return 'npm';
  }

  /**
   * 安装依赖
   */
  private async installDependencies(
    container: Docker.Container,
    packageManager: string
  ): Promise<void> {
    // 先安装包管理器（如果需要）
    if (packageManager === 'pnpm') {
      await this.execCommand(container, ['npm', 'install', '-g', 'pnpm'], '📦 安装 pnpm');
    } else if (packageManager === 'yarn') {
      await this.execCommand(container, ['npm', 'install', '-g', 'yarn'], '📦 安装 Yarn');
    }

    // 检查是否存在 lock 文件
    let hasLockFile = false;
    try {
      const lockFiles: Record<string, string> = {
        npm: 'package-lock.json',
        yarn: 'yarn.lock',
        pnpm: 'pnpm-lock.yaml',
      };

      const lockFile = lockFiles[packageManager];
      if (lockFile) {
        const exec = await container.exec({
          Cmd: ['test', '-f', lockFile],
          AttachStdout: false,
          AttachStderr: false,
        });
        await exec.start({ hijack: false });
        const inspectData = await exec.inspect();
        hasLockFile = inspectData.ExitCode === 0;
      }
    } catch {}

    // 根据是否有 lock 文件选择安装命令
    const commands: Record<string, { withLock: string; withoutLock: string }> = {
      npm: {
        withLock: 'npm ci --prefer-offline --no-audit --include=dev',
        withoutLock: 'npm install --prefer-offline --no-audit --include=dev',
      },
      yarn: {
        withLock: 'yarn install --frozen-lockfile --prefer-offline',
        withoutLock: 'yarn install --prefer-offline',
      },
      pnpm: {
        withLock: 'pnpm install --frozen-lockfile --prefer-offline',
        withoutLock: 'pnpm install --prefer-offline',
      },
    };

    const cmdConfig = commands[packageManager] || commands.npm;
    const cmd = hasLockFile ? cmdConfig.withLock : cmdConfig.withoutLock;

    this.emit('log', hasLockFile ? '🔒 检测到 lock 文件，使用精确版本安装' : '⚠️  未检测到 lock 文件，使用常规安装');
    await this.execCommand(container, ['sh', '-c', cmd], `📦 安装依赖 (${packageManager})`);
  }
}
