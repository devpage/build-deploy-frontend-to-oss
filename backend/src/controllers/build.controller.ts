import { Response } from 'express';
import { AppDataSource } from '../config/database';
import { BuildRecord, BuildStatus } from '../entities/build-record.entity';
import { Project } from '../entities/project.entity';
import { BuildLog } from '../entities/build-log.entity';
import { BuildOrchestrator } from '../services/build-orchestrator.service';
import { AuthRequest } from '../middlewares/auth.middleware';
import { logger } from '../utils/logger';
import * as fs from 'fs';
import * as path from 'path';

const buildRecordRepo = AppDataSource.getRepository(BuildRecord);
const projectRepo = AppDataSource.getRepository(Project);
const buildLogRepo = AppDataSource.getRepository(BuildLog);

export class BuildController {
  /**
   * 获取构建列表
   */
  static async list(req: AuthRequest, res: Response) {
    try {
      const { projectId } = req.query;

      const where: any = {};
      if (projectId) {
        where.projectId = projectId;
      }

      const builds = await buildRecordRepo.find({
        where,
        relations: ['project', 'triggeredByUser'],
        order: { createdAt: 'DESC' },
        take: 50,
      });

      res.json(builds);
    } catch (error) {
      logger.error('获取构建列表失败:', error);
      res.status(500).json({ error: '获取构建列表失败' });
    }
  }

  /**
   * 获取构建详情
   */
  static async get(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const build = await buildRecordRepo.findOne({
        where: { id },
        relations: ['project', 'triggeredByUser'],
      });

      if (!build) {
        return res.status(404).json({ error: '构建记录不存在' });
      }

      res.json(build);
    } catch (error) {
      logger.error('获取构建详情失败:', error);
      res.status(500).json({ error: '获取构建详情失败' });
    }
  }

  /**
   * 创建构建任务
   */
  static async create(req: AuthRequest, res: Response) {
    try {
      const { projectId, branch } = req.body;

      const project = await projectRepo.findOne({ where: { id: projectId } });

      if (!project) {
        return res.status(404).json({ error: '项目不存在' });
      }

      // 创建构建记录
      const build = buildRecordRepo.create({
        projectId,
        branch,
        status: BuildStatus.PENDING,
        triggeredBy: req.user!.id,
      });

      await buildRecordRepo.save(build);

      logger.info(`创建构建任务: ${build.id} for ${project.name}/${branch}`);

      // 异步执行构建
      const orchestrator = new BuildOrchestrator();
      orchestrator.startBuild(build.id).catch(error => {
        logger.error(`构建执行失败: ${build.id}`, error);
      });

      res.status(201).json(build);
    } catch (error) {
      logger.error('创建构建失败:', error);
      res.status(500).json({ error: '创建构建失败' });
    }
  }

  /**
   * 获取构建日志
   */
  static async getLogs(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const logs = await buildLogRepo.find({
        where: { buildRecordId: id },
        order: { lineNumber: 'ASC' },
      });

      res.json(logs);
    } catch (error) {
      logger.error('获取构建日志失败:', error);
      res.status(500).json({ error: '获取构建日志失败' });
    }
  }

  /**
   * 取消构建
   */
  static async cancel(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const build = await buildRecordRepo.findOne({ where: { id } });

      if (!build) {
        return res.status(404).json({ error: '构建记录不存在' });
      }

      if (build.status !== BuildStatus.PENDING && build.status !== BuildStatus.RUNNING) {
        return res.status(400).json({ error: '只能取消等待中或运行中的构建' });
      }

      build.status = BuildStatus.CANCELLED;
      build.finishedAt = new Date();
      await buildRecordRepo.save(build);

      logger.info(`取消构建: ${id}`);

      res.json(build);
    } catch (error) {
      logger.error('取消构建失败:', error);
      res.status(500).json({ error: '取消构建失败' });
    }
  }

  /**
   * 删除构建记录
   */
  static async delete(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const build = await buildRecordRepo.findOne({ where: { id } });

      if (!build) {
        return res.status(404).json({ error: '构建记录不存在' });
      }

      // 不允许删除正在运行的构建
      if (build.status === BuildStatus.RUNNING) {
        return res.status(400).json({ error: '不能删除正在运行的构建，请先取消' });
      }

      const BASE_DIR = process.env.BUILD_BASE_DIR || '/tmp/vendor-engine';
      const buildDir = path.join(BASE_DIR, 'builds', `build-${id}`);

      // 删除构建产物目录
      if (fs.existsSync(buildDir)) {
        try {
          fs.rmSync(buildDir, { recursive: true, force: true });
          logger.info(`已删除构建产物目录: ${buildDir}`);
        } catch (err) {
          logger.error(`删除构建产物目录失败: ${buildDir}`, err);
          // 继续删除数据库记录，即使文件删除失败
        }
      }

      // 删除构建日志（如果没有级联删除）
      await buildLogRepo.delete({ buildRecordId: id });

      // 删除构建记录
      await buildRecordRepo.remove(build);

      logger.info(`删除构建记录: ${id}`);

      res.json({ message: '构建记录已删除' });
    } catch (error) {
      logger.error('删除构建记录失败:', error);
      res.status(500).json({ error: '删除构建记录失败' });
    }
  }
}
