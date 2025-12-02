import { Gitlab } from '@gitbeaker/node';
import { logger } from '../utils/logger';

export interface GitLabBranch {
  name: string;
  commit: {
    id: string;
    message: string;
    committed_date: string;
  };
}

export interface GitLabProject {
  id: number;
  name: string;
  description: string;
  http_url_to_repo: string;
  default_branch: string;
}

export class GitLabService {
  private client: InstanceType<typeof Gitlab>;

  constructor(host: string, token: string) {
    this.client = new Gitlab({
      host,
      token,
    });
  }

  /**
   * 获取项目信息
   */
  async getProject(projectId: number): Promise<GitLabProject> {
    try {
      const project = await this.client.Projects.show(projectId);
      return project as any;
    } catch (error) {
      logger.error('获取 GitLab 项目失败:', error);
      throw new Error('无法连接到 GitLab 或项目不存在');
    }
  }

  /**
   * 获取项目所有分支
   */
  async getBranches(projectId: number): Promise<GitLabBranch[]> {
    try {
      const branches = await this.client.Branches.all(projectId);
      return branches as any;
    } catch (error) {
      logger.error('获取分支列表失败:', error);
      throw new Error('获取分支列表失败');
    }
  }

  /**
   * 获取特定分支信息
   */
  async getBranch(projectId: number, branchName: string): Promise<GitLabBranch> {
    try {
      const branch = await this.client.Branches.show(projectId, branchName);
      return branch as any;
    } catch (error) {
      logger.error(`获取分支 ${branchName} 失败:`, error);
      throw new Error(`分支 ${branchName} 不存在`);
    }
  }

  /**
   * 获取提交信息
   */
  async getCommit(projectId: number, sha: string) {
    try {
      const commit = await this.client.Commits.show(projectId, sha);
      return commit;
    } catch (error) {
      logger.error('获取提交信息失败:', error);
      throw new Error('获取提交信息失败');
    }
  }

  /**
   * 搜索项目
   */
  async searchProjects(search: string): Promise<GitLabProject[]> {
    try {
      const projects = await this.client.Projects.search(search);
      return projects as any;
    } catch (error) {
      logger.error('搜索项目失败:', error);
      throw new Error('搜索项目失败');
    }
  }
}
