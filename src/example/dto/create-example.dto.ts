import {
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
} from 'class-validator';

export class CreateExampleDto {
  /** The name of the example item */
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  name: string;

  /** Email address for contact */
  @IsEmail()
  email: string;

  /** Age must be between 1 and 120 */
  @IsInt()
  @Min(1)
  @Max(120)
  age: number;

  /** Optional description of the item */
  @IsString()
  @IsOptional()
  description?: string;
}
