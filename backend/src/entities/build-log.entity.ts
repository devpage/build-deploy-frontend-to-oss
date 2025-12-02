import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { BuildRecord } from './build-record.entity';

@Entity('build_logs')
export class BuildLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'int' })
  lineNumber: number;

  @ManyToOne(() => BuildRecord, (build) => build.logs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'buildRecordId' })
  buildRecord: BuildRecord;

  @Column()
  buildRecordId: string;

  @CreateDateColumn()
  createdAt: Date;
}
