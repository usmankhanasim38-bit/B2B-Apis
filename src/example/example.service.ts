import { Injectable, NotFoundException } from '@nestjs/common';
import {
  CreateExampleDto,
  ExampleListResponseDto,
  ExampleQueryDto,
  ExampleResponseDto,
  UpdateExampleDto,
} from './dto';

@Injectable()
export class ExampleService {
  private examples: ExampleResponseDto[] = [];
  private idCounter = 1;

  create(createExampleDto: CreateExampleDto): ExampleResponseDto {
    const example: ExampleResponseDto = {
      id: this.idCounter++,
      ...createExampleDto,
      createdAt: new Date(),
    };
    this.examples.push(example);
    return example;
  }

  findAll(query: ExampleQueryDto): ExampleListResponseDto {
    let filtered = [...this.examples];

    if (query.search) {
      const search = query.search.toLowerCase();
      filtered = filtered.filter(
        (e) =>
          e.name.toLowerCase().includes(search) ||
          e.email.toLowerCase().includes(search),
      );
    }

    const total = filtered.length;
    const start = (query.page! - 1) * query.limit!;
    const data = filtered.slice(start, start + query.limit!);

    return { data, total };
  }

  findOne(id: number): ExampleResponseDto {
    const example = this.examples.find((e) => e.id === id);
    if (!example) {
      throw new NotFoundException(`Example with ID ${id} not found`);
    }
    return example;
  }

  update(id: number, updateExampleDto: UpdateExampleDto): ExampleResponseDto {
    const index = this.examples.findIndex((e) => e.id === id);
    if (index === -1) {
      throw new NotFoundException(`Example with ID ${id} not found`);
    }
    this.examples[index] = { ...this.examples[index], ...updateExampleDto };
    return this.examples[index];
  }

  remove(id: number): void {
    const index = this.examples.findIndex((e) => e.id === id);
    if (index === -1) {
      throw new NotFoundException(`Example with ID ${id} not found`);
    }
    this.examples.splice(index, 1);
  }
}
