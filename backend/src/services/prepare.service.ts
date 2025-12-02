import fs from 'fs-extra';
import path from 'path';
import { logger } from '../utils/logger';

export class PrepareService {
  private readonly BASE_DIR = process.env.BUILD_BASE_DIR || '/tmp/vendor-engine';

  /**
   * 初始化系统（只需执行一次）
   */
  async initializeSystem(): Promise<void> {
    try {
      logger.info('初始化构建系统...');

      // 1. 创建基础目录
      await fs.ensureDir(path.join(this.BASE_DIR, 'builds'));
      await fs.ensureDir(path.join(this.BASE_DIR, 'cache/npm'));
      await fs.ensureDir(path.join(this.BASE_DIR, 'cache/yarn'));
      await fs.ensureDir(path.join(this.BASE_DIR, 'cache/pnpm-store'));
      await fs.ensureDir(path.join(this.BASE_DIR, 'config'));

      // 2. 创建 .npmrc（淘宝镜像）
      const npmrcContent = `
# 淘宝镜像
registry=https://registry.npmmirror.com

# 其他镜像
sass_binary_site=https://npmmirror.com/mirrors/node-sass
phantomjs_cdnurl=https://npmmirror.com/mirrors/phantomjs
electron_mirror=https://npmmirror.com/mirrors/electron
chromedriver_cdnurl=https://npmmirror.com/mirrors/chromedriver
puppeteer_download_host=https://npmmirror.com/mirrors

# cache 配置
cache=/cache/npm
`.trim();

      await fs.writeFile(path.join(this.BASE_DIR, 'config/.npmrc'), npmrcContent);

      // 3. 创建 .yarnrc
      const yarnrcContent = `
registry "https://registry.npmmirror.com"
cache-folder "/cache/yarn"
`.trim();

      await fs.writeFile(path.join(this.BASE_DIR, 'config/.yarnrc'), yarnrcContent);

      // 4. 创建 .pnpmrc
      const pnpmrcContent = `
registry=https://registry.npmmirror.com
store-dir=/cache/pnpm-store
`.trim();

      await fs.writeFile(path.join(this.BASE_DIR, 'config/.pnpmrc'), pnpmrcContent);

      logger.info('✅ 构建系统初始化完成');
      logger.info(`📁 基础目录: ${this.BASE_DIR}`);

    } catch (error) {
      logger.error('初始化失败:', error);
      throw error;
    }
  }

  /**
   * 为每次构建准备目录
   */
  async prepareBuildDirectory(buildId: string): Promise<{
    buildDir: string;
    sourceDir: string;
    distDir: string;
  }> {
    const buildDir = path.join(this.BASE_DIR, 'builds', `build-${buildId}`);
    const sourceDir = path.join(buildDir, 'source');
    const distDir = path.join(buildDir, 'dist');

    await fs.ensureDir(sourceDir);
    await fs.ensureDir(distDir);

    return {
      buildDir,
      sourceDir,
      distDir,
    };
  }

  /**
   * 清理旧的构建目录
   */
  async cleanOldBuilds(keepDays: number = 7): Promise<void> {
    try {
      const buildsDir = path.join(this.BASE_DIR, 'builds');
      const items = await fs.readdir(buildsDir);

      const now = Date.now();
      const keepMs = keepDays * 24 * 60 * 60 * 1000;

      let cleaned = 0;

      for (const item of items) {
        const itemPath = path.join(buildsDir, item);
        const stat = await fs.stat(itemPath);

        if (stat.isDirectory() && now - stat.mtimeMs > keepMs) {
          await fs.remove(itemPath);
          cleaned++;
          logger.debug(`清理旧构建: ${item}`);
        }
      }

      if (cleaned > 0) {
        logger.info(`✅ 清理了 ${cleaned} 个旧构建目录`);
      }

    } catch (error) {
      logger.error('清理旧构建失败:', error);
    }
  }
}
