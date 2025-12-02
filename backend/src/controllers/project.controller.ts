import { Response } from 'express';
import { AppDataSource } from '../config/database';
import { Project } from '../entities/project.entity';
import { GitLabService } from '../services/gitlab.service';
import { AuthRequest } from '../middlewares/auth.middleware';
import { logger } from '../utils/logger';

const projectRepo = AppDataSource.getRepository(Project);

export class ProjectController {
  /**
   * 获取项目列表
   */
  static async list(req: AuthRequest, res: Response) {
    try {
      const projects = await projectRepo.find({
        where: { ownerId: req.user!.id },
        relations: ['ossConfig'],
        order: { createdAt: 'DESC' },
      });

      res.json(projects);
    } catch (error) {
      logger.error('获取项目列表失败:', error);
      res.status(500).json({ error: '获取项目列表失败' });
    }
  }

  /**
   * 获取项目详情
   */
  static async get(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const project = await projectRepo.findOne({
        where: { id },
        relations: ['owner', 'ossConfig'],
      });

      if (!project) {
        return res.status(404).json({ error: '项目不存在' });
      }

      res.json(project);
    } catch (error) {
      logger.error('获取项目详情失败:', error);
      res.status(500).json({ error: '获取项目详情失败' });
    }
  }

  /**
   * 创建项目
   */
  static async create(req: AuthRequest, res: Response) {
    try {
      const {
        name,
        description,
        gitUrl,
        gitlabProjectId,
        gitToken,
        packageManager,
        buildCommand,
        distPath,
        ossConfigId,
      } = req.body;

      const project = projectRepo.create({
        name,
        description,
        gitUrl,
        gitlabProjectId,
        gitToken,
        packageManager: packageManager || 'npm',
        buildCommand: buildCommand || 'npm run build',
        distPath: distPath || 'dist',
        ossConfigId,
        ownerId: req.user!.id,
      });

      await projectRepo.save(project);

      logger.info(`创建项目: ${name} by ${req.user!.username}`);

      res.status(201).json(project);
    } catch (error) {
      logger.error('创建项目失败:', error);
      res.status(500).json({ error: '创建项目失败' });
    }
  }

  /**
   * 更新项目
   */
  static async update(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const project = await projectRepo.findOne({ where: { id } });

      if (!project) {
        return res.status(404).json({ error: '项目不存在' });
      }

      Object.assign(project, req.body);
      await projectRepo.save(project);

      logger.info(`更新项目: ${project.name}`);

      res.json(project);
    } catch (error) {
      logger.error('更新项目失败:', error);
      res.status(500).json({ error: '更新项目失败' });
    }
  }

  /**
   * 删除项目
   */
  static async delete(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const project = await projectRepo.findOne({ where: { id } });

      if (!project) {
        return res.status(404).json({ error: '项目不存在' });
      }

      await projectRepo.remove(project);

      logger.info(`删除项目: ${project.name}`);

      res.json({ message: '项目已删除' });
    } catch (error) {
      logger.error('删除项目失败:', error);
      res.status(500).json({ error: '删除项目失败' });
    }
  }

  /**
   * 获取项目分支列表
   */
  static async getBranches(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const project = await projectRepo.findOne({ where: { id } });

      if (!project) {
        return res.status(404).json({ error: '项目不存在' });
      }

      // 检查是否配置了 GitLab 项目 ID
      if (!project.gitlabProjectId) {
        // GitHub 或其他 Git 托管平台，返回提示信息
        return res.json([
          {
            name: 'main',
            commit: {
              id: '',
              message: '请手动输入分支名称（如 main, master, develop）',
              committed_date: new Date().toISOString()
            }
          }
        ]);
      }

      const gitlabService = new GitLabService(
        process.env.GITLAB_URL || 'http://localhost:8080',
        project.gitToken || process.env.GITLAB_TOKEN || ''
      );

      const branches = await gitlabService.getBranches(project.gitlabProjectId);

      res.json(branches);
    } catch (error) {
      logger.error('获取分支列表失败:', error);
      res.status(500).json({ error: '获取分支列表失败' });
    }
  }
}
