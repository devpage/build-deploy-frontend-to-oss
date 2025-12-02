import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { ProjectController } from '../controllers/project.controller';
import { BuildController } from '../controllers/build.controller';
import { DeployController } from '../controllers/deploy.controller';
import { OSSConfigController } from '../controllers/oss-config.controller';
import { authMiddleware } from '../middlewares/auth.middleware';

const router = Router();

// ========== 认证路由 ==========
router.post('/auth/register', AuthController.register);
router.post('/auth/login', AuthController.login);
router.get('/auth/me', authMiddleware, AuthController.me);

// ========== 项目路由 ==========
router.get('/projects', authMiddleware, ProjectController.list);
router.get('/projects/:id', authMiddleware, ProjectController.get);
router.post('/projects', authMiddleware, ProjectController.create);
router.put('/projects/:id', authMiddleware, ProjectController.update);
router.delete('/projects/:id', authMiddleware, ProjectController.delete);
router.get('/projects/:id/branches', authMiddleware, ProjectController.getBranches);

// ========== 构建路由 ==========
router.get('/builds', authMiddleware, BuildController.list);
router.get('/builds/:id', authMiddleware, BuildController.get);
router.post('/builds', authMiddleware, BuildController.create);
router.post('/builds/:id/cancel', authMiddleware, BuildController.cancel);
router.delete('/builds/:id', authMiddleware, BuildController.delete);
router.get('/builds/:id/logs', authMiddleware, BuildController.getLogs);

// ========== 发布路由 ==========
router.get('/deploys', authMiddleware, DeployController.list);
router.post('/deploys', authMiddleware, DeployController.create);
router.post('/deploys/:id/rollback', authMiddleware, DeployController.rollback);

// ========== OSS配置路由 ==========
router.get('/oss-configs', authMiddleware, OSSConfigController.getAll);
router.get('/oss-configs/:id', authMiddleware, OSSConfigController.getOne);
router.post('/oss-configs', authMiddleware, OSSConfigController.create);
router.put('/oss-configs/:id', authMiddleware, OSSConfigController.update);
router.delete('/oss-configs/:id', authMiddleware, OSSConfigController.delete);

export default router;
