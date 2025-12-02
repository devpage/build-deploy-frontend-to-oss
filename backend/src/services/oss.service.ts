import * as qiniu from 'qiniu';
import OSS from 'ali-oss';
import COS from 'cos-nodejs-sdk-v5';
import fs from 'fs-extra';
import path from 'path';
import { logger } from '../utils/logger';

export enum OSSProvider {
  QINIU = 'qiniu',
  ALIYUN = 'aliyun',
  TENCENT = 'tencent',
}

export interface OSSConfig {
  provider: OSSProvider;
  bucket: string;
  // Qiniu
  accessKey?: string;
  secretKey?: string;
  domain?: string;
  // Aliyun
  region?: string;
  accessKeyId?: string;
  accessKeySecret?: string;
  // Tencent
  secretId?: string;
  appId?: string;
}

export interface UploadResult {
  success: boolean;
  filesCount: number;
  totalSize: number;
  cdnUrl: string;
  error?: string;
}

export class OSSService {
  /**
   * 上传目录到 OSS
   */
  static async uploadDirectory(
    localDir: string,
    remotePrefix: string,
    config: OSSConfig
  ): Promise<UploadResult> {
    try {
      logger.info(`开始上传到 ${config.provider}: ${localDir} -> ${remotePrefix}`);

      let result: UploadResult;

      switch (config.provider) {
        case OSSProvider.QINIU:
          result = await this.uploadToQiniu(localDir, remotePrefix, config);
          break;
        case OSSProvider.ALIYUN:
          result = await this.uploadToAliyun(localDir, remotePrefix, config);
          break;
        case OSSProvider.TENCENT:
          result = await this.uploadToTencent(localDir, remotePrefix, config);
          break;
        default:
          throw new Error(`不支持的 OSS 提供商: ${config.provider}`);
      }

      logger.info(`上传完成: ${result.filesCount} 个文件, 总大小: ${result.totalSize} 字节`);
      return result;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('上传失败:', error);
      return {
        success: false,
        filesCount: 0,
        totalSize: 0,
        cdnUrl: '',
        error: errorMessage,
      };
    }
  }

  /**
   * 上传到七牛云
   */
  private static async uploadToQiniu(
    localDir: string,
    remotePrefix: string,
    config: OSSConfig
  ): Promise<UploadResult> {
    const mac = new qiniu.auth.digest.Mac(config.accessKey!, config.secretKey!);
    const putPolicy = new qiniu.rs.PutPolicy({
      scope: config.bucket,
    });
    const uploadToken = putPolicy.uploadToken(mac);

    const qiniuConfig = new qiniu.conf.Config();
    const formUploader = new qiniu.form_up.FormUploader(qiniuConfig);
    const putExtra = new qiniu.form_up.PutExtra();

    const files = await this.getAllFiles(localDir);
    let filesCount = 0;
    let totalSize = 0;

    for (const file of files) {
      const relativePath = path.relative(localDir, file);
      const remoteKey = path.join(remotePrefix, relativePath).replace(/\\/g, '/');

      await new Promise((resolve, reject) => {
        formUploader.putFile(uploadToken, remoteKey, file, putExtra, (err, body, info) => {
          if (err) {
            reject(err);
          } else if (info.statusCode === 200) {
            filesCount++;
            const stats = fs.statSync(file);
            totalSize += stats.size;
            logger.debug(`已上传: ${remoteKey}`);
            resolve(body);
          } else {
            reject(new Error(`上传失败: ${info.statusCode}`));
          }
        });
      });
    }

    const cdnUrl = config.domain
      ? `https://${config.domain}/${remotePrefix}`
      : `https://${config.bucket}.qiniudn.com/${remotePrefix}`;

    return {
      success: true,
      filesCount,
      totalSize,
      cdnUrl,
    };
  }

  /**
   * 上传到阿里云 OSS
   */
  private static async uploadToAliyun(
    localDir: string,
    remotePrefix: string,
    config: OSSConfig
  ): Promise<UploadResult> {
    const client = new OSS({
      region: config.region!,
      accessKeyId: config.accessKeyId!,
      accessKeySecret: config.accessKeySecret!,
      bucket: config.bucket,
    });

    const files = await this.getAllFiles(localDir);
    let filesCount = 0;
    let totalSize = 0;

    for (const file of files) {
      const relativePath = path.relative(localDir, file);
      const remoteKey = path.join(remotePrefix, relativePath).replace(/\\/g, '/');

      await client.put(remoteKey, file);

      filesCount++;
      const stats = fs.statSync(file);
      totalSize += stats.size;
      logger.debug(`已上传: ${remoteKey}`);
    }

    const cdnUrl = `https://${config.bucket}.${config.region}.aliyuncs.com/${remotePrefix}`;

    return {
      success: true,
      filesCount,
      totalSize,
      cdnUrl,
    };
  }

  /**
   * 上传到腾讯云 COS
   */
  private static async uploadToTencent(
    localDir: string,
    remotePrefix: string,
    config: OSSConfig
  ): Promise<UploadResult> {
    const cos = new COS({
      SecretId: config.secretId!,
      SecretKey: config.secretKey!,
    });

    const files = await this.getAllFiles(localDir);
    let filesCount = 0;
    let totalSize = 0;

    for (const file of files) {
      const relativePath = path.relative(localDir, file);
      const remoteKey = path.join(remotePrefix, relativePath).replace(/\\/g, '/');

      await new Promise((resolve, reject) => {
        cos.putObject(
          {
            Bucket: config.bucket,
            Region: config.region!,
            Key: remoteKey,
            Body: fs.createReadStream(file),
          },
          (err, data) => {
            if (err) {
              reject(err);
            } else {
              filesCount++;
              const stats = fs.statSync(file);
              totalSize += stats.size;
              logger.debug(`已上传: ${remoteKey}`);
              resolve(data);
            }
          }
        );
      });
    }

    const cdnUrl = `https://${config.bucket}.cos.${config.region}.myqcloud.com/${remotePrefix}`;

    return {
      success: true,
      filesCount,
      totalSize,
      cdnUrl,
    };
  }

  /**
   * 递归获取目录下所有文件
   */
  private static async getAllFiles(dir: string): Promise<string[]> {
    const files: string[] = [];

    const items = await fs.readdir(dir);

    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stat = await fs.stat(fullPath);

      if (stat.isDirectory()) {
        const subFiles = await this.getAllFiles(fullPath);
        files.push(...subFiles);
      } else {
        files.push(fullPath);
      }
    }

    return files;
  }
}
