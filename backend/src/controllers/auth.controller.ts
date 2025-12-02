import { Request, Response } from 'express';
import { AppDataSource } from '../config/database';
import { User, UserRole } from '../entities/user.entity';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { logger } from '../utils/logger';

const userRepo = AppDataSource.getRepository(User);

export class AuthController {
  /**
   * 用户注册
   */
  static async register(req: Request, res: Response) {
    try {
      const { username, email, password, role } = req.body;

      // 检查用户是否存在
      const existingUser = await userRepo.findOne({
        where: [{ username }, { email }],
      });

      if (existingUser) {
        return res.status(400).json({ error: '用户名或邮箱已存在' });
      }

      // 加密密码
      const hashedPassword = await bcrypt.hash(password, 10);

      // 创建用户
      const user = userRepo.create({
        username,
        email,
        password: hashedPassword,
        role: role || UserRole.DEVELOPER,
      });

      await userRepo.save(user);

      logger.info(`新用户注册: ${username}`);

      res.status(201).json({
        message: '注册成功',
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
        },
      });
    } catch (error) {
      logger.error('注册失败:', error);
      res.status(500).json({ error: '注册失败' });
    }
  }

  /**
   * 用户登录
   */
  static async login(req: Request, res: Response) {
    try {
      const { username, password } = req.body;

      // 查找用户
      const user = await userRepo.findOne({ where: { username } });

      if (!user) {
        return res.status(401).json({ error: '用户名或密码错误' });
      }

      // 验证密码
      const isPasswordValid = await bcrypt.compare(password, user.password);

      if (!isPasswordValid) {
        return res.status(401).json({ error: '用户名或密码错误' });
      }

      // 生成 JWT
      // @ts-ignore - expiresIn accepts string format like '7d'
      const token = jwt.sign(
        {
          id: user.id,
          username: user.username,
          role: user.role,
        },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
      );

      logger.info(`用户登录: ${username}`);

      res.json({
        message: '登录成功',
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
        },
      });
    } catch (error) {
      logger.error('登录失败:', error);
      res.status(500).json({ error: '登录失败' });
    }
  }

  /**
   * 获取当前用户信息
   */
  static async me(req: any, res: Response) {
    try {
      const user = await userRepo.findOne({ where: { id: req.user.id } });

      if (!user) {
        return res.status(404).json({ error: '用户不存在' });
      }

      res.json({
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      });
    } catch (error) {
      logger.error('获取用户信息失败:', error);
      res.status(500).json({ error: '获取用户信息失败' });
    }
  }
}
