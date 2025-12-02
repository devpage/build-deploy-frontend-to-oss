import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';

export enum OSSProvider {
  QINIU = 'qiniu',
  ALIYUN = 'aliyun',
  TENCENT = 'tencent',
}

@Entity('oss_configs')
export class OSSConfig {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string; // 配置名称，如 "生产环境-七牛云"

  @Column({
    type: 'enum',
    enum: OSSProvider,
  })
  provider: OSSProvider;

  @Column({ type: 'jsonb' })
  config: {
    // Qiniu
    accessKey?: string;
    secretKey?: string;
    bucket?: string;
    domain?: string;
    // Aliyun
    region?: string;
    accessKeyId?: string;
    accessKeySecret?: string;
    // Tencent
    secretId?: string;
    appId?: string;
  };

  @Column({ type: 'text', nullable: true })
  description: string; // 配置说明

  @Column({ default: true })
  isActive: boolean;

  // 所有者
  @ManyToOne(() => User)
  @JoinColumn({ name: 'ownerId' })
  owner: User;

  @Column()
  ownerId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
