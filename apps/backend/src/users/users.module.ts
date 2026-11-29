import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { UserInvitationService } from './user-invitation.service';
import { PatientSignUpController } from './patient-sign-up.controller';
import { PatientSignUpService } from './patient-sign-up.service';
import { CognitoAdminService } from './cognito-admin.service';
import { User } from './user.entity';
import { CognitoModule } from '../cognito/cognito.module';

@Module({
  imports: [TypeOrmModule.forFeature([User]), CognitoModule],
  controllers: [UsersController, PatientSignUpController],
  providers: [
    UsersService,
    UserInvitationService,
    PatientSignUpService,
    CognitoAdminService,
  ],
  exports: [UsersService],
})
export class UsersModule {}