import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/**
 * Request body for POST /sign-up/patient.
 *
 * There is intentionally no `role`/`status` field: this endpoint can only ever
 * create patients, and the controller's ValidationPipe uses
 * `forbidNonWhitelisted`, so a request that tries to send one is rejected with
 * 400 instead of being silently ignored.
 *
 * There is also intentionally no `password` field: the patient's password only
 * ever goes from the browser straight to Cognito. Sending one here is rejected
 * the same way.
 */
export class PatientSignUpDto {
  @ApiProperty({ example: 'pat.patient@example.com' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: 'email must be a valid email address' })
  @MaxLength(254)
  email!: string;

  @ApiProperty({ example: 'Pat' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'firstName must not be blank' })
  @MaxLength(100)
  firstName!: string;

  @ApiProperty({ example: 'Patient' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'lastName must not be blank' })
  @MaxLength(100)
  lastName!: string;
}
