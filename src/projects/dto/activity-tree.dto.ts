import { ApiProperty } from '@nestjs/swagger';

export class ActivityTreeNodeDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ required: false, nullable: true })
  unit: string | null;

  @ApiProperty({ required: false, nullable: true })
  quantity: number | null;

  @ApiProperty({ required: false, nullable: true })
  BOQunitRate: number | null;

  @ApiProperty({ required: false, nullable: true })
  BOQamount: number | null;

  @ApiProperty({ required: false, nullable: true })
  BOQbudgetamount: number | null;

  @ApiProperty({ required: false, nullable: true })
  status: string | null;

  @ApiProperty({ required: false, nullable: true })
  outlineLevel: number | null;

  @ApiProperty({ type: () => [ActivityTreeNodeDto] })
  children: ActivityTreeNodeDto[];
}

