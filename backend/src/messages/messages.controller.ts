import {
  Controller, Get, Post, Put, Delete, Patch, Body, Param, Query,
  UseGuards, Request, Ip, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiConsumes } from '@nestjs/swagger';
import { MessagesService } from './messages.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { UpdateMessageDto } from './dto/update-message.dto';
import { QueryMessageDto } from './dto/query-message.dto';
import { Roles, IvrRole } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { IsString, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

class PromoteDto {
  @ApiProperty({ example: 'TEST' })
  @IsString()
  targetStatus: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  changeNote?: string;
}

class RollbackDto {
  @ApiProperty({ type: Number })
  targetVersion: number;
}

@ApiTags('messages')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('messages')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post()
  @Roles(IvrRole.ADMIN, IvrRole.EDITOR)
  @ApiOperation({ summary: 'Create a new message' })
  create(@Body() dto: CreateMessageDto, @Request() req, @Ip() ip: string) {
    return this.messagesService.create(dto, req.user, ip);
  }

  @Get()
  @ApiOperation({ summary: 'List messages with filters' })
  findAll(@Query() query: QueryMessageDto) {
    return this.messagesService.findAll(query);
  }

  @Get('preview')
  @ApiOperation({ summary: 'Preview active messages for a given state and time' })
  previewActive(@Query('state') state: string, @Query('datetime') datetime?: string) {
    return this.messagesService.previewActive(state, datetime);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get message by ID' })
  findOne(@Param('id') id: string) {
    return this.messagesService.findOne(id);
  }

  @Put(':id')
  @Roles(IvrRole.ADMIN, IvrRole.EDITOR)
  @ApiOperation({ summary: 'Update a message' })
  update(@Param('id') id: string, @Body() dto: UpdateMessageDto, @Request() req, @Ip() ip: string) {
    return this.messagesService.update(id, dto, req.user, ip);
  }

  @Post(':id/promote')
  @Roles(IvrRole.ADMIN, IvrRole.EDITOR, IvrRole.APPROVER)
  @ApiOperation({ summary: 'Promote message to next status (DRAFT->TEST->PROD)' })
  promote(@Param('id') id: string, @Body() dto: PromoteDto, @Request() req, @Ip() ip: string) {
    return this.messagesService.promote(id, dto.targetStatus as any, dto.changeNote || '', req.user, ip);
  }

  @Post(':id/rollback')
  @Roles(IvrRole.ADMIN, IvrRole.EDITOR)
  @ApiOperation({ summary: 'Rollback message to a previous version' })
  rollback(@Param('id') id: string, @Body() dto: RollbackDto, @Request() req, @Ip() ip: string) {
    return this.messagesService.rollback(id, dto.targetVersion, req.user, ip);
  }

  @Get(':id/versions')
  @ApiOperation({ summary: 'Get version history for a message' })
  getVersions(@Param('id') id: string) {
    return this.messagesService.getVersions(id);
  }

  @Delete(':id')
  @Roles(IvrRole.ADMIN)
  @ApiOperation({ summary: 'Soft-delete a message' })
  remove(@Param('id') id: string, @Request() req, @Ip() ip: string) {
    return this.messagesService.remove(id, req.user, ip);
  }

  @Post(':id/audio')
  @Roles(IvrRole.ADMIN, IvrRole.EDITOR)
  @ApiOperation({ summary: 'Upload audio file for message' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('audio', {
      storage: diskStorage({
        destination: process.env.UPLOAD_DIR || './uploads',
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `${req.params.id}-${uniqueSuffix}-${file.originalname}`);
        },
      }),
      limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
    }),
  )
  uploadAudio(@Param('id') id: string, @UploadedFile() file: Express.Multer.File, @Request() req, @Ip() ip: string) {
    const audioPath = file.path;
    return this.messagesService.update(id, { audioFile: audioPath } as any, req.user, ip);
  }
}
