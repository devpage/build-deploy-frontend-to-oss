import { Response } from 'express';
import { AppDataSource } from '../config/database';
import { DeployRecord, DeployStatus } from '../entities/deploy-record.entity';
import { BuildRecord, BuildStatus } from '../entities/build-record.entity';
import { OSSService } from '../services/oss.service';
import { AuthRequest } from '../middlewares/auth.middleware';
import { logger } from '../utils/logger';

const deployRecordRepo = AppDataSource.getRepository(DeployRecord);
const buildRecordRepo = AppDataSource.getRepository(BuildRecord);

export class DeployController {
  /**
   * 获取发布列表
   */
  static async list(req: AuthRequest, res: Response) {
    try {
      const { buildRecordId } = req.query;

      const where: any = {};
      if (buildRecordId) {
        where.buildRecordId = buildRecordId;
      }

      const deploys = await deployRecordRepo.find({
        where,
        relations: ['buildRecord', 'buildRecord.project', 'deployedByUser'],
        order: { createdAt: 'DESC' },
        take: 50,
      });

      res.json(deploys);
    } catch (error) {
      logger.error('获取发布列表失败:', error);
      res.status(500).json({ error: '获取发布列表失败' });
    }
  }

  /**
   * 创建发布任务
   */
  static async create(req: AuthRequest, res: Response) {
    try {
      const { buildRecordId } = req.body;

      const buildRecord = await buildRecordRepo.findOne({
        where: { id: buildRecordId },
        relations: ['project', 'project.ossConfig'],
      });

      if (!buildRecord) {
        return res.status(404).json({ error: '构建记录不存在' });
      }

      if (buildRecord.status !== BuildStatus.SUCCESS) {
        return res.status(400).json({ error: '只能发布构建成功的记录' });
      }

      if (!buildRecord.project.ossConfig) {
        return res.status(400).json({ error: '项目未配置 OSS' });
      }

      // 创建发布记录
      const deploy = deployRecordRepo.create({
        buildRecordId,
        status: DeployStatus.PENDING,
        deployedBy: req.user!.id,
      });

      await deployRecordRepo.save(deploy);

      logger.info(`创建发布任务: ${deploy.id} for build ${buildRecordId}`);

      // 异步执行发布
      DeployController.executeDeploy(deploy.id, buildRecord).catch(error => {
        logger.error(`发布执行失败: ${deploy.id}`, error);
      });

      res.status(201).json(deploy);
    } catch (error) {
      logger.error('创建发布失败:', error);
      res.status(500).json({ error: '创建发布失败' });
    }
  }

  /**
   * 执行发布
   */
  private static async executeDeploy(deployId: string, buildRecord: BuildRecord) {
    let deploy = await deployRecordRepo.findOne({ where: { id: deployId } });

    if (!deploy) return;

    try {
      // 更新状态
      deploy.status = DeployStatus.DEPLOYING;
      await deployRecordRepo.save(deploy);

      // 上传到 OSS
      const remotePrefix = `${buildRecord.project.name}/${buildRecord.branch}/${Date.now()}`;

      const result = await OSSService.uploadDirectory(
        buildRecord.artifactPath!,
        remotePrefix,
        {
          provider: buildRecord.project.ossConfig.provider,
          bucket: buildRecord.project.ossConfig.config.bucket!,
          ...buildRecord.project.ossConfig.config,
        }
      );

      if (result.success) {
        deploy.status = DeployStatus.SUCCESS;
        deploy.cdnUrl = result.cdnUrl;
        deploy.filesCount = result.filesCount;
        deploy.totalSize = result.totalSize;
      } else {
        deploy.status = DeployStatus.FAILED;
        deploy.errorMessage = result.error || '';
      }

      deploy.finishedAt = new Date();
      await deployRecordRepo.save(deploy);

      logger.info(`发布完成: ${deployId}, 状态: ${deploy.status}`);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(`发布失败: ${deployId}`, error);

      deploy.status = DeployStatus.FAILED;
      deploy.errorMessage = errorMessage;
      deploy.finishedAt = new Date();
      await deployRecordRepo.save(deploy);
    }
  }

  /**
   * 回滚发布
   */
  static async rollback(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const oldDeploy = await deployRecordRepo.findOne({
        where: { id },
        relations: ['buildRecord', 'buildRecord.project'],
      });

      if (!oldDeploy) {
        return res.status(404).json({ error: '发布记录不存在' });
      }

      // 创建新的发布记录（重新发布旧版本）
      const newDeploy = deployRecordRepo.create({
        buildRecordId: oldDeploy.buildRecordId,
        status: DeployStatus.PENDING,
        deployedBy: req.user!.id,
      });

      await deployRecordRepo.save(newDeploy);

      logger.info(`回滚发布: ${id} -> ${newDeploy.id}`);

      // 异步执行发布
      DeployController.executeDeploy(newDeploy.id, oldDeploy.buildRecord).catch(error => {
        logger.error(`回滚执行失败: ${newDeploy.id}`, error);
      });

      res.status(201).json(newDeploy);
    } catch (error) {
      logger.error('回滚发布失败:', error);
      res.status(500).json({ error: '回滚发布失败' });
    }
  }
}
