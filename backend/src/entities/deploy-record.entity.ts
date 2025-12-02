import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { BuildRecord } from './build-record.entity';
import { User } from './user.entity';

export enum DeployStatus {
  PENDING = 'pending',
  DEPLOYING = 'deploying',
  SUCCESS = 'success',
  FAILED = 'failed',
}

@Entity('deploy_records')
export class DeployRecord {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: DeployStatus,
    default: DeployStatus.PENDING,
  })
  status: DeployStatus;

  @Column({ type: 'text', nullable: true })
  cdnUrl: string;

  @Column({ type: 'text', nullable: true })
  errorMessage: string;

  @Column({ type: 'int', default: 0 })
  filesCount: number; // 上传文件数量

  @Column({ type: 'bigint', default: 0 })
  totalSize: number; // 总大小（字节）

  @ManyToOne(() => BuildRecord, (build) => build.deploys)
  @JoinColumn({ name: 'buildRecordId' })
  buildRecord: BuildRecord;

  @Column()
  buildRecordId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'deployedBy' })
  deployedByUser: User;

  @Column()
  deployedBy: string;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  finishedAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
