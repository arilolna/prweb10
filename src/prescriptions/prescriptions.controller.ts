import { Body, Controller, Get, HttpCode, Param, Patch } from '@nestjs/common';
import { UpdatePrescriptionStatusDto } from './dto/update-prescription-status.dto';
import { PrescriptionsService } from './prescriptions.service';

@Controller('prescriptions')
export class PrescriptionsController {
  constructor(private readonly prescriptionsService: PrescriptionsService) {}

  @Get()
  findAll() {
    return this.prescriptionsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.prescriptionsService.findOne(id);
  }

  /** PATCH /prescriptions/101/status: оновлює статус, шле подію в кімнату та лист. */
  @Patch(':id/status')
  @HttpCode(200)
  updateStatus(@Param('id') id: string, @Body() dto: UpdatePrescriptionStatusDto) {
    return this.prescriptionsService.updateStatus(id, dto);
  }
}
