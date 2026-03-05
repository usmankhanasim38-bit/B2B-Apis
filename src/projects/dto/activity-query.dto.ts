import { PaginationQueryDto } from '../../common/dto';

/**
 * DTO for querying main activities with pagination
 */
export class MainActivityQueryDto extends PaginationQueryDto {}

/**
 * DTO for querying sub-activities with pagination
 */
export class SubActivityQueryDto extends PaginationQueryDto {}
