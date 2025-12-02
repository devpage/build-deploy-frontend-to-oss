import axios, { AxiosInstance } from 'axios';

class ApiService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: '/api',
      timeout: 30000,
    });

    // 请求拦截器
    this.client.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // 响应拦截器
    this.client.interceptors.response.use(
      (response) => response.data,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('token');
          window.location.href = '/login';
        }
        return Promise.reject(error.response?.data || error);
      }
    );
  }

  // ========== 认证 ==========
  async login(username: string, password: string) {
    return this.client.post('/auth/login', { username, password });
  }

  async register(data: { username: string; email: string; password: string }) {
    return this.client.post('/auth/register', data);
  }

  async getMe() {
    return this.client.get('/auth/me');
  }

  // ========== 项目 ==========
  async getProjects() {
    return this.client.get('/projects');
  }

  async getProject(id: string) {
    return this.client.get(`/projects/${id}`);
  }

  async createProject(data: any) {
    return this.client.post('/projects', data);
  }

  async updateProject(id: string, data: any) {
    return this.client.put(`/projects/${id}`, data);
  }

  async deleteProject(id: string) {
    return this.client.delete(`/projects/${id}`);
  }

  async getProjectBranches(id: string) {
    return this.client.get(`/projects/${id}/branches`);
  }

  // ========== 构建 ==========
  async getBuilds(projectId?: string) {
    return this.client.get('/builds', { params: { projectId } });
  }

  async getBuild(id: string) {
    return this.client.get(`/builds/${id}`);
  }

  async createBuild(data: { projectId: string; branch: string }) {
    return this.client.post('/builds', data);
  }

  async cancelBuild(id: string) {
    return this.client.post(`/builds/${id}/cancel`);
  }

  async deleteBuild(id: string) {
    return this.client.delete(`/builds/${id}`);
  }

  async getBuildLogs(id: string) {
    return this.client.get(`/builds/${id}/logs`);
  }

  // ========== 发布 ==========
  async getDeploys(buildRecordId?: string) {
    return this.client.get('/deploys', { params: { buildRecordId } });
  }

  async createDeploy(data: { buildRecordId: string }) {
    return this.client.post('/deploys', data);
  }

  async rollbackDeploy(id: string) {
    return this.client.post(`/deploys/${id}/rollback`);
  }

  // ========== OSS配置 ==========
  async getOSSConfigs() {
    return this.client.get('/oss-configs');
  }

  async getOSSConfig(id: string) {
    return this.client.get(`/oss-configs/${id}`);
  }

  async createOSSConfig(data: any) {
    return this.client.post('/oss-configs', data);
  }

  async updateOSSConfig(id: string, data: any) {
    return this.client.put(`/oss-configs/${id}`, data);
  }

  async deleteOSSConfig(id: string) {
    return this.client.delete(`/oss-configs/${id}`);
  }
}

export default new ApiService();
