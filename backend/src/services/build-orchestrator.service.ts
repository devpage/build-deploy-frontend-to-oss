import { AppDataSource } from '../config/database';
import { BuildRecord, BuildStatus } from '../entities/build-record.entity';
import { BuildLog } from '../entities/build-log.entity';
import { Project } from '../entities/project.entity';
import { DockerBuildService } from './docker-build.service';
import { GitLabService } from './gitlab.service';
import { WebSocketService } from './websocket.service';
import { PrepareService } from './prepare.service';
import { logger } from '../utils/logger';

export class BuildOrchestrator {
  private buildRecordRepo = AppDataSource.getRepository(BuildRecord);
  private buildLogRepo = AppDataSource.getRepository(BuildLog);
  private prepareService = new PrepareService();

  /**
   * 开始构建
   */
  async startBuild(buildId: string): Promise<void> {
    let buildRecord = await this.buildRecordRepo.findOne({
      where: { id: buildId },
      relations: ['project'],
    });

    if (!buildRecord) {
      throw new Error('构建记录不存在');
    }

    try {
      // 准备构建目录
      await this.prepareService.prepareBuildDirectory(buildId);

      // 更新状态为运行中
      buildRecord.status = BuildStatus.RUNNING;
      buildRecord.startedAt = new Date();
      await this.buildRecordRepo.save(buildRecord);

      WebSocketService.emitBuildStatus(buildId, 'running');

      // 获取分支信息（仅 GitLab）
      if (buildRecord.project.gitlabProjectId) {
        const gitlabService = new GitLabService(
          process.env.GITLAB_URL || 'http://localhost:8080',
          buildRecord.project.gitToken || process.env.GITLAB_TOKEN || ''
        );

        const branch = await gitlabService.getBranch(
          buildRecord.project.gitlabProjectId,
          buildRecord.branch
        );

        buildRecord.commit = branch.commit.id;
        buildRecord.commitMessage = branch.commit.message;
        await this.buildRecordRepo.save(buildRecord);
      } else {
        // GitHub 或其他平台，使用默认值
        buildRecord.commit = 'latest';
        buildRecord.commitMessage = `Build from ${buildRecord.branch} branch`;
        await this.buildRecordRepo.save(buildRecord);
      }

      // 执行构建
      const dockerBuilder = new DockerBuildService();

      // 监听日志
      let lineNumber = 0;
      dockerBuilder.on('log', (log: string) => {
        lineNumber++;

        // 保存到数据库（非阻塞）
        this.buildLogRepo.save({
          buildRecordId: buildId,
          content: log,
          lineNumber,
        }).catch(err => {
          logger.error('保存构建日志失败:', err);
        });

        // 实时推送到前端
        WebSocketService.emitBuildLog(buildId, log);
      });

      // 执行构建
      const result = await dockerBuilder.executeBuild({
        buildId,
        gitUrl: buildRecord.project.gitUrl,
        branch: buildRecord.branch,
        buildCommand: buildRecord.project.buildCommand,
        distPath: buildRecord.project.distPath,
        packageManager: buildRecord.project.packageManager,
        gitToken: buildRecord.project.gitToken,
      });

      // 更新构建结果
      if (result.success) {
        buildRecord.status = BuildStatus.SUCCESS;
        buildRecord.artifactPath = result.artifactPath || '';
      } else {
        buildRecord.status = BuildStatus.FAILED;
        buildRecord.errorMessage = result.error || '';
      }

      buildRecord.duration = result.duration;
      buildRecord.finishedAt = new Date();
      await this.buildRecordRepo.save(buildRecord);

      WebSocketService.emitBuildStatus(buildId, buildRecord.status, {
        duration: result.duration,
        artifactPath: result.artifactPath,
        error: result.error,
      });

      logger.info(`构建完成: ${buildId}, 状态: ${buildRecord.status}`);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(`构建失败: ${buildId}`, error);

      buildRecord.status = BuildStatus.FAILED;
      buildRecord.errorMessage = errorMessage;
      buildRecord.finishedAt = new Date();
      await this.buildRecordRepo.save(buildRecord);

      WebSocketService.emitBuildStatus(buildId, 'failed', {
        error: errorMessage,
      });
    }
  }
}
