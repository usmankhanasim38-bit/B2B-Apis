import { ApiProperty } from '@nestjs/swagger';

export class CustomerAddressResponseDto {
  @ApiProperty({
    description: 'Customer account number',
    example: 'EC000038',
  })
  customerAccount: string;

  @ApiProperty({
    description: 'Data area ID (company/legal entity)',
    example: 'ps',
  })
  dataAreaId: string;

  @ApiProperty({
    description: 'Full primary address',
    example: '9440 Emaar Square, Building No. 3 Downtown, DUBAI, UAE',
  })
  fullPrimaryAddress: string;

  @ApiProperty({
    description: 'Address description',
    example: 'Dubai Hills Estate LLC',
  })
  addressDescription: string;

  @ApiProperty({
    description: 'City',
    example: 'DUBAI',
  })
  city: string;

  @ApiProperty({
    description: 'Street address',
    example: '9440 Emaar Square, Building No. 3 Downtown',
  })
  street: string;

  @ApiProperty({
    description: 'Country/Region ID',
    example: 'UAE',
  })
  countryRegionId: string;

  @ApiProperty({
    description: 'State',
    example: '',
    nullable: true,
  })
  state: string;

  @ApiProperty({
    description: 'Zip code',
    example: '',
    nullable: true,
  })
  zipCode: string;

  @ApiProperty({
    description: 'Address location ID',
    example: '000000454',
  })
  addressLocationId: string;

  @ApiProperty({
    description: 'Address latitude (GPS coordinate)',
    example: 25.2048,
    nullable: true,
  })
  latitude?: number;

  @ApiProperty({
    description: 'Address longitude (GPS coordinate)',
    example: 55.2708,
    nullable: true,
  })
  longitude?: number;

  @ApiProperty({
    description: 'Delivery address description',
    example: 'Dubai Hills Estate LLC',
    nullable: true,
  })
  deliveryAddressDescription?: string;

  @ApiProperty({
    description: 'Delivery address street',
    example: '9440 Emaar Square, Building No. 3',
    nullable: true,
  })
  deliveryAddressStreet?: string;

  @ApiProperty({
    description: 'Delivery address city',
    example: 'DUBAI',
    nullable: true,
  })
  deliveryAddressCity?: string;
}
