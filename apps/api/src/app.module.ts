import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ConfigModule } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { AuthModule } from "./modules/auth/auth.module";
import { PrismaModule } from "./modules/prisma/prisma.module";
import { JwtAuthGuard } from "./common/guards/jwt-auth.guard";
import { PermissionsGuard } from "./common/guards/permissions.guard";
import { HealthModule } from "./modules/health/health.module";
import { UsersModule } from "./modules/users/users.module";
import { RbacModule } from "./modules/rbac/rbac.module";
import { TenantsModule } from "./modules/tenants/tenants.module";
import { TenantConfigModule } from "./modules/tenant-config/tenant-config.module";
import { ChannelsModule } from "./modules/channels/channels.module";
import { ConversationsModule } from "./modules/conversations/conversations.module";
import { ContactsModule } from "./modules/contacts/contacts.module";
import { TicketsModule } from "./modules/tickets/tickets.module";
import { CampaignsModule } from "./modules/campaigns/campaigns.module";
import { TemplatesModule } from "./modules/templates/templates.module";
import { BusinessModule } from "./modules/business/business.module";
import { WhatsappModule } from "./modules/whatsapp/whatsapp.module";
import { AuditModule } from "./modules/audit/audit.module";
import { WidgetModule } from "./modules/widget/widget.module";
import { InternalToolsModule } from "./modules/internal-tools/internal-tools.module";
import { QueueModule } from "./modules/queue/queue.module";
import { AgentConfigModule } from "./modules/agent-config/agent-config.module";
import { AgentRunsModule } from "./modules/agent-runs/agent-runs.module";
import { ToolCallsModule } from "./modules/tool-calls/tool-calls.module";
import { MetricsModule } from "./modules/metrics/metrics.module";
import { RealtimeModule } from "./modules/realtime/realtime.module";
import { AiModule } from "./modules/ai/ai.module";
import { SearchModule } from "./modules/search/search.module";
import { IntegrationsModule } from "./modules/integrations/integrations.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    JwtModule.register({ global: true }),
    PrismaModule,
    HealthModule,
    AuthModule,
    UsersModule,
    RbacModule,
    TenantsModule,
    TenantConfigModule,
    ChannelsModule,
    ConversationsModule,
    ContactsModule,
    TicketsModule,
    CampaignsModule,
    TemplatesModule,
    BusinessModule,
    WhatsappModule,
    AuditModule,
    QueueModule,
    WidgetModule,
    InternalToolsModule,
    AgentConfigModule,
    AgentRunsModule,
    ToolCallsModule,
    MetricsModule,
    RealtimeModule,
    AiModule,
    SearchModule,
    IntegrationsModule
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard }
  ]
})
export class AppModule {}
