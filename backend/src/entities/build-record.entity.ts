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
import { Project } from './project.entity';
import { User } from './user.entity';
import { DeployRecord } from './deploy-record.entity';
import { BuildLog } from './build-log.entity';

export enum BuildStatus {
  PENDING = 'pending',
  RUNNING = 'running',
  SUCCESS = 'success',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

@Entity('build_records')
export class BuildRecord {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  branch: string;

  @Column({ nullable: true })
  commit: string;

  @Column({ nullable: true })
  commitMessage: string;

  @Column({
    type: 'enum',
    enum: BuildStatus,
    default: BuildStatus.PENDING,
  })
  status: BuildStatus;

  @Column({ type: 'text', nullable: true })
  artifactPath: string;

  @Column({ type: 'text', nullable: true })
  errorMessage: string;

  @Column({ type: 'int', default: 0 })
  duration: number; // 构建耗时（秒）

  @ManyToOne(() => Project, (project) => project.builds)
  @JoinColumn({ name: 'projectId' })
  project: Project;

  @Column()
  projectId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'triggeredBy' })
  triggeredByUser: User;

  @Column()
  triggeredBy: string;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  startedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  finishedAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => BuildLog, (log) => log.buildRecord)
  logs: BuildLog[];

  @OneToMany(() => DeployRecord, (deploy) => deploy.buildRecord)
  deploys: DeployRecord[];
}
