import { Request, Response } from 'express';
import { AppDataSource } from '../config/database';
import { OSSConfig } from '../entities/oss-config.entity';
import { AuthRequest } from '../middlewares/auth.middleware';
import { logger } from '../utils/logger';

const ossConfigRepo = AppDataSource.getRepository(OSSConfig);

export class OSSConfigController {
  /**
   * 获取所有OSS配置
   */
  static async getAll(req: AuthRequest, res: Response) {
    try {
      const configs = await ossConfigRepo.find({
        where: { ownerId: req.user!.id },
        order: { createdAt: 'DESC' },
      });

      // 不返回敏感信息到前端（脱敏）
      const sanitized = configs.map(config => ({
        ...config,
        config: {
          ...config.config,
          // 隐藏密钥，只显示部分字符
          accessKey: config.config.accessKey ? `${config.config.accessKey.substring(0, 6)}****` : undefined,
          secretKey: '****',
          accessKeyId: config.config.accessKeyId ? `${config.config.accessKeyId.substring(0, 6)}****` : undefined,
          accessKeySecret: '****',
          secretId: config.config.secretId ? `${config.config.secretId.substring(0, 6)}****` : undefined,
        },
      }));

      res.json(sanitized);
    } catch (error) {
      logger.error('获取OSS配置失败:', error);
      res.status(500).json({ error: '获取OSS配置失败' });
    }
  }

  /**
   * 获取单个OSS配置
   */
  static async getOne(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const config = await ossConfigRepo.findOne({
        where: { id, ownerId: req.user!.id },
      });

      if (!config) {
        return res.status(404).json({ error: 'OSS配置不存在' });
      }

      // 脱敏
      const sanitized = {
        ...config,
        config: {
          ...config.config,
          accessKey: config.config.accessKey ? `${config.config.accessKey.substring(0, 6)}****` : undefined,
          secretKey: '****',
          accessKeyId: config.config.accessKeyId ? `${config.config.accessKeyId.substring(0, 6)}****` : undefined,
          accessKeySecret: '****',
          secretId: config.config.secretId ? `${config.config.secretId.substring(0, 6)}****` : undefined,
        },
      };

      res.json(sanitized);
    } catch (error) {
      logger.error('获取OSS配置失败:', error);
      res.status(500).json({ error: '获取OSS配置失败' });
    }
  }

  /**
   * 创建OSS配置
   */
  static async create(req: AuthRequest, res: Response) {
    try {
      const { name, provider, config, description } = req.body;

      // 详细的验证信息
      const missingFields = [];
      if (!name) missingFields.push('name');
      if (!provider) missingFields.push('provider');
      if (!config || Object.keys(config).length === 0) missingFields.push('config');

      if (missingFields.length > 0) {
        return res.status(400).json({
          error: `缺少必要参数: ${missingFields.join(', ')}`,
          details: { name, provider, config }
        });
      }

      const ossConfig = ossConfigRepo.create({
        name,
        provider,
        config,
        description,
        ownerId: req.user!.id,
      });

      await ossConfigRepo.save(ossConfig);

      logger.info(`创建OSS配置: ${ossConfig.id} - ${name}`);
      res.status(201).json(ossConfig);
    } catch (error) {
      logger.error('创建OSS配置失败:', error);
      res.status(500).json({ error: '创建OSS配置失败' });
    }
  }

  /**
   * 更新OSS配置
   */
  static async update(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const { name, provider, config, description, isActive } = req.body;

      const ossConfig = await ossConfigRepo.findOne({
        where: { id, ownerId: req.user!.id },
      });

      if (!ossConfig) {
        return res.status(404).json({ error: 'OSS配置不存在' });
      }

      // 更新字段
      if (name !== undefined) ossConfig.name = name;
      if (provider !== undefined) ossConfig.provider = provider;
      if (config !== undefined) {
        // 如果某些敏感字段是 ****, 则保留原值
        const mergedConfig = { ...config };
        if (config.secretKey === '****') {
          mergedConfig.secretKey = ossConfig.config.secretKey;
        }
        if (config.accessKeySecret === '****') {
          mergedConfig.accessKeySecret = ossConfig.config.accessKeySecret;
        }
        ossConfig.config = mergedConfig;
      }
      if (description !== undefined) ossConfig.description = description;
      if (isActive !== undefined) ossConfig.isActive = isActive;

      await ossConfigRepo.save(ossConfig);

      logger.info(`更新OSS配置: ${id}`);
      res.json(ossConfig);
    } catch (error) {
      logger.error('更新OSS配置失败:', error);
      res.status(500).json({ error: '更新OSS配置失败' });
    }
  }

  /**
   * 删除OSS配置
   */
  static async delete(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const ossConfig = await ossConfigRepo.findOne({
        where: { id, ownerId: req.user!.id },
      });

      if (!ossConfig) {
        return res.status(404).json({ error: 'OSS配置不存在' });
      }

      // TODO: 检查是否有项目正在使用此配置

      await ossConfigRepo.remove(ossConfig);

      logger.info(`删除OSS配置: ${id}`);
      res.json({ message: 'OSS配置已删除' });
    } catch (error) {
      logger.error('删除OSS配置失败:', error);
      res.status(500).json({ error: '删除OSS配置失败' });
    }
  }
}
