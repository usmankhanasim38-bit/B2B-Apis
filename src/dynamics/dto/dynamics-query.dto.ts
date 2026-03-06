import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class DynamicsQueryDto {
  /** OData $filter expression (e.g., "CustomerAccount eq 'US-001'") */
  @IsString()
  @IsOptional()
  $filter?: string;

  /** Comma-separated list of fields to return (e.g., "CustomerAccount,CustomerName") */
  @IsString()
  @IsOptional()
  $select?: string;

  /** Maximum number of records to return */
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
  @IsOptional()
  $top?: number;

  /** Number of records to skip (for pagination) */
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @IsOptional()
  $skip?: number;

  /** OData $orderby expression (e.g., "CustomerName asc") */
  @IsString()
  @IsOptional()
  $orderby?: string;

  /** Include total count in response */
  @Type(() => Boolean)
  @IsBoolean()
  @IsOptional()
  $count?: boolean;

  /** Enable cross-company query (query across all companies/data areas) */
  @Type(() => Boolean)
  @IsBoolean()
  @IsOptional()
  'cross-company'?: boolean;
}
