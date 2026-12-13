import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { PaymentEventsRepository } from '../../domains/payment-events/payment-events.repository.js';
import {
  createOneBodySchema,
  getListQuerySchema,
  type CreateOneBodyDto,
  type GetListQueryDto,
} from './dto/index.js';

@Controller('payment-events')
export class PaymentEventsController {
  constructor(private readonly paymentEvents: PaymentEventsRepository) {}

  @Get()
  public getList(
    @Query({ schema: getListQuerySchema }) { from, to }: GetListQueryDto,
  ) {
    return this.paymentEvents.getList({ from, to });
  }

  @Get(':id')
  public getOne(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.paymentEvents.getOne(id);
  }

  @Post()
  public createOne(
    @Body({ schema: createOneBodySchema }) createDto: CreateOneBodyDto,
  ) {
    return this.paymentEvents.createOne(createDto);
  }

  @Put(':id')
  public updateOne(
    @Param('id', ParseIntPipe) id: number,
    @Body({ schema: createOneBodySchema }) updateDto: CreateOneBodyDto,
  ) {
    return this.paymentEvents.updateOne(id, updateDto);
  }

  @Delete(':id')
  public deleteOne(@Param('id', ParseIntPipe) id: number) {
    return this.paymentEvents.deleteOne(id);
  }
}