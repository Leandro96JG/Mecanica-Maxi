import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CatalogoService } from './catalogo.service';
import { CreateCatalogoItemDto, UpdateCatalogoItemDto } from './dto/catalogo.dto';

@ApiTags('Catálogo de Servicios y Repuestos')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('catalogo')
export class CatalogoController {
  constructor(private readonly catalogoService: CatalogoService) {}

  @Get()
  @ApiOperation({ summary: 'Listar ítems frecuentes del catálogo de taller' })
  list(@Query('q') q?: string, @Query('onlyActive') onlyActive?: string) {
    return this.catalogoService.list(q, onlyActive === 'true');
  }

  @Post()
  @ApiOperation({ summary: 'Crear nuevo trabajo o repuesto frecuente en catálogo' })
  create(@Body() dto: CreateCatalogoItemDto) {
    return this.catalogoService.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar ítem o precio base del catálogo' })
  update(@Param('id') id: string, @Body() dto: UpdateCatalogoItemDto) {
    return this.catalogoService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar ítem del catálogo' })
  remove(@Param('id') id: string) {
    return this.catalogoService.remove(id);
  }
}
