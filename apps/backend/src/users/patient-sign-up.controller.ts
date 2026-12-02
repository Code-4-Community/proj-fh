import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiBadGatewayResponse,
  ApiBadRequestResponse,
  ApiInternalServerErrorResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';
import { PatientSignUpService } from './patient-sign-up.service';
import { PatientSignUpDto } from './dto/patient-sign-up.dto';
import { PatientSignUpResponse } from './dto/patient-sign-up.response';

/**
 * Public self sign up. Its only route creates PATIENT accounts; staff and
 * admins are invited by an admin through POST /users instead.
 */
@ApiTags('Sign Up')
@Controller('sign-up')
export class PatientSignUpController {
  constructor(private readonly patientSignUpService: PatientSignUpService) {}

  /**
   * Starts a patient sign up. Public: no token is needed.
   *
   * The body is only first name, last name, and email. `forbidNonWhitelisted`
   * rejects anything else with 400, including `role`/`status` (so this cannot
   * create any other kind of user) and `password` (passwords go straight from
   * the browser to Cognito, never through the backend).
   *
   * @param dto The validated sign up details.
   * @returns 202 with a generic message, whether or not the email was already
   * taken, so the response never reveals which accounts exist.
   */
  @Post('patient')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Sign up as a patient' })
  @ApiAcceptedResponse({
    type: PatientSignUpResponse,
    description:
      'Same response for new and existing emails. For a new email, a PATIENT user was created in Cognito ' +
      'and the database, and Cognito emailed a one-time verification code (a temporary password) used to verify the email.',
  })
  @ApiBadRequestResponse({
    description:
      'Blank name, invalid email, or an extra field such as role, status or password.',
  })
  @ApiTooManyRequestsResponse({
    description: 'Cognito email or request limit reached.',
  })
  @ApiBadGatewayResponse({
    description: 'Cognito could not deliver the email. No account was kept.',
  })
  @ApiInternalServerErrorResponse({
    description:
      'A lookup or Cognito call failed, or the database save failed and the Cognito user was rolled back.',
  })
  signUpPatient(
    @Body(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    )
    dto: PatientSignUpDto,
  ): Promise<PatientSignUpResponse> {
    return this.patientSignUpService.signUp(dto);
  }
}
