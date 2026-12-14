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
import { GetPaymentEventsListUseCase } from '@application/payment-events/use-cases/index.js';
import { PaymentEventsRepository } from '@infrastructure/payment-events/payment-events.repository.js';
import {
  createOneBodySchema,
  getListQuerySchema,
  updateOneBodySchema,
  type CreateOneBodyDto,
  type GetListQueryDto,
  type UpdateOneBodyDto,
} from './dto/index.js';

@Controller('payment-events')
export class PaymentEventsController {
  constructor(
    private readonly getPaymentEventsList: GetPaymentEventsListUseCase,
    private readonly paymentEvents: PaymentEventsRepository,
  ) {}

  @Get()
  public getList(
    @Query({ schema: getListQuerySchema }) { from, to }: GetListQueryDto,
  ) {
    return this.getPaymentEventsList.execute({ from, to });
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
    @Body({ schema: updateOneBodySchema }) updateDto: UpdateOneBodyDto,
  ) {
    return this.paymentEvents.updateOne(id, updateDto);
  }

  @Delete(':id')
  public deleteOne(@Param('id', ParseIntPipe) id: number) {
    return this.paymentEvents.deleteOne(id);
  }
}