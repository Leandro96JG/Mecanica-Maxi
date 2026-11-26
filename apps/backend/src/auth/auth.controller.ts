import { Controller, Post, Body, Get, UseGuards, Request, HttpCode, HttpStatus, Ip } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { Public } from './decorators/public.decorator';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { LoginRateLimiter } from './login-rate-limiter';

@ApiTags('Autenticación')
@Controller('auth')
export class AuthController {
  private readonly loginLimiter = new LoginRateLimiter();

  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Iniciar sesión para Maxi o mecánicos' })
  @ApiResponse({ status: 200, description: 'Login exitoso, devuelve JWT Bearer Token' })
  @ApiResponse({ status: 401, description: 'Credenciales inválidas' })
  @ApiResponse({ status: 429, description: 'Demasiados intentos de ingreso' })
  async login(@Body() loginDto: LoginDto, @Ip() ip: string) {
    const key = ip || 'unknown';
    this.loginLimiter.consume(key);
    const result = await this.authService.login(loginDto);
    this.loginLimiter.reset(key);
    return result;
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('profile')
  @ApiOperation({ summary: 'Obtener datos del usuario autenticado' })
  getProfile(@Request() req: any) {
    return req.user;
  }
}
