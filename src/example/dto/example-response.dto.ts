export class ExampleResponseDto {
  id: number;
  name: string;
  email: string;
  age: number;
  description?: string;
  createdAt: Date;
}

export class ExampleListResponseDto {
  data: ExampleResponseDto[];
  total: number;
}
