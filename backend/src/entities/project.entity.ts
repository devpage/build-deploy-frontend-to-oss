import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';
import { BuildRecord } from './build-record.entity';
import { OSSConfig } from './oss-config.entity';

export enum PackageManager {
  NPM = 'npm',
  YARN = 'yarn',
  PNPM = 'pnpm',
}

@Entity('projects')
export class Project {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  // GitLab 配置
  @Column()
  gitUrl: string;

  @Column({ nullable: true })
  gitlabProjectId: number;

  @Column({ nullable: true })
  gitToken: string;

  // 构建配置
  @Column({
    type: 'enum',
    enum: PackageManager,
    default: PackageManager.NPM,
  })
  packageManager: PackageManager;

  @Column({ default: 'npm run build' })
  buildCommand: string;

  @Column({ default: 'dist' })
  distPath: string;

  // OSS 配置关联
  @ManyToOne(() => OSSConfig, { nullable: true })
  @JoinColumn({ name: 'ossConfigId' })
  ossConfig: OSSConfig;

  @Column({ nullable: true })
  ossConfigId: string;

  // 所有者
  @ManyToOne(() => User, (user) => user.projects)
  @JoinColumn({ name: 'ownerId' })
  owner: User;

  @Column()
  ownerId: string;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => BuildRecord, (build) => build.project)
  builds: BuildRecord[];
}
