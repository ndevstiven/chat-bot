import { Controller, Get, Query } from "@nestjs/common";
import { IsInt, IsOptional, IsString, Max, Min, MinLength } from "class-validator";
import { Transform } from "class-transformer";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { TenantId } from "../../common/decorators/tenant.decorator";
import { SearchService } from "./search.service";

class SearchQueryDto {
  @IsString()
  @MinLength(2)
  q: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  @Transform(({ value }) => parseInt(value, 10))
  limit?: number;
}

@Controller("search")
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  @Permissions("conversations.read")
  search(@TenantId() tenantId: string, @Query() query: SearchQueryDto) {
    return this.searchService.search(tenantId, query.q, query.limit);
  }
}
