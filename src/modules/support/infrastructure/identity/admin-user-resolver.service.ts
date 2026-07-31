import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};

export type ResolvedAdminUser = {
  userId: string;
  fullName?: string | null;
  email: string;
  nationalId?: string | null;
  status?: string | null;
  accountSource: 'USER_ACCOUNTS';
};

export type AdminBankAccount = {
  id: string;
  userId: string;
  accountNumberMasked: string;
  currency: string;
  balanceMinor: number;
  status: string;
  fabricTxId?: string | null;
  failureReason?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type ResolvedAdminProfile = {
  adminEmail: string;
  adminUser: ResolvedAdminUser;
  accounts: AdminBankAccount[];
};

@Injectable()
export class AdminUserResolverService {
  private readonly logger = new Logger(AdminUserResolverService.name);
  private cachedUser: { value: ResolvedAdminUser; expiresAt: number } | null =
    null;

  constructor(private readonly configService: ConfigService) {}

  /**
   * Resolve the support administrator's mobile-account userId by email through IAM.
   * Chat Service never uses a hard-coded user UUID and never connects directly to IAM's DB.
   * IAM's /users/by-email endpoint is the owner of the user_accounts lookup.
   */
  async resolveSupportAdmin(): Promise<ResolvedAdminUser> {
    const now = Date.now();
    if (this.cachedUser && this.cachedUser.expiresAt > now) {
      return this.cachedUser.value;
    }

    const adminEmail = this.getAdminEmail();
    const iamBaseUrl = this.getIamBaseUrl();
    const url = `${iamBaseUrl}/api/auth/users/by-email?email=${encodeURIComponent(adminEmail)}`;

    const response = await this.fetchWithTimeout(url);
    if (!response.ok) {
      const body = await response.text();
      throw new Error(
        `Unable to resolve support admin mobile user by email ${adminEmail}. ` +
          `IAM returned ${response.status}: ${body}`,
      );
    }

    const payload = (await response.json()) as ApiResponse<
      Omit<ResolvedAdminUser, 'accountSource'> & {
        accountSource?: string | null;
      }
    >;
    if (!payload.success || !payload.data?.userId) {
      throw new Error(
        `IAM response did not contain userId for admin email ${adminEmail}`,
      );
    }

    if (
      payload.data.accountSource &&
      payload.data.accountSource !== 'USER_ACCOUNTS'
    ) {
      throw new Error(
        `IAM lookup for ${adminEmail} did not come from user_accounts`,
      );
    }

    if (!this.isUuid(payload.data.userId)) {
      throw new Error(
        `IAM returned an invalid user_accounts UUID for ${adminEmail}`,
      );
    }

    const resolvedEmail = payload.data.email?.trim().toLowerCase();
    if (resolvedEmail !== adminEmail) {
      throw new Error(
        `IAM returned a different email while resolving support admin: ${resolvedEmail ?? 'missing'}`,
      );
    }

    if (payload.data.status && payload.data.status.toUpperCase() !== 'ACTIVE') {
      throw new Error(
        `Support admin mobile user is not ACTIVE: ${payload.data.status}`,
      );
    }

    const ttlMs = Number(
      this.configService.get<string>('SUPPORT_ADMIN_CACHE_MS') ?? '60000',
    );
    const mobileUser: ResolvedAdminUser = {
      ...payload.data,
      accountSource: 'USER_ACCOUNTS',
    };

    this.cachedUser = {
      value: mobileUser,
      expiresAt: now + Math.max(1000, ttlMs),
    };

    this.logger.log(
      `Resolved support admin mobile user source=user_accounts email=${adminEmail} userId=${mobileUser.userId}`,
    );
    return mobileUser;
  }

  async getAdminAccounts(): Promise<AdminBankAccount[]> {
    const admin = await this.resolveSupportAdmin();
    const accountBaseUrl = this.getAccountServiceBaseUrl();
    const url = `${accountBaseUrl}/internal/accounts/users/${encodeURIComponent(admin.userId)}`;

    const response = await this.fetchWithTimeout(url);
    if (!response.ok) {
      const body = await response.text();
      throw new Error(
        `Unable to load support admin accounts. Account Service returned ${response.status}: ${body}`,
      );
    }

    const payload = (await response.json()) as ApiResponse<AdminBankAccount[]>;
    return Array.isArray(payload.data) ? payload.data : [];
  }

  async getAdminProfile(): Promise<ResolvedAdminProfile> {
    const adminUser = await this.resolveSupportAdmin();
    const accounts = await this.getAdminAccounts();
    return {
      adminEmail: this.getAdminEmail(),
      adminUser,
      accounts,
    };
  }

  clearCache(): void {
    this.cachedUser = null;
  }

  private async fetchWithTimeout(url: string): Promise<Response> {
    const timeoutMs = Number(
      this.configService.get<string>('INTERNAL_HTTP_TIMEOUT_MS') ?? '5000',
    );

    try {
      return await fetch(url, {
        method: 'GET',
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(Math.max(1000, timeoutMs)),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(
        `Internal identity request failed for ${url}: ${message}`,
      );
    }
  }

  private isUuid(value: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    );
  }

  private getAdminEmail(): string {
    return (
      this.configService.get<string>('SUPPORT_ADMIN_EMAIL') ??
      'asmaylbae522@gmail.com'
    )
      .trim()
      .toLowerCase();
  }

  private getIamBaseUrl(): string {
    return (
      this.configService.get<string>('IAM_SERVICE_BASE_URL') ??
      'http://localhost:8081'
    ).replace(/\/+$/, '');
  }

  private getAccountServiceBaseUrl(): string {
    return (
      this.configService.get<string>('ACCOUNT_SERVICE_BASE_URL') ??
      'http://localhost:8086'
    ).replace(/\/+$/, '');
  }
}
