import { IsEmail, IsNotEmpty, IsStrongPassword } from 'class-validator';
import { IsUsername } from '../../identity/decorators/validators/is-username.validator';
import { MatchWith } from '../../../common/decorators/validators/match-with.validator';


export class SignUpDto {
  @IsNotEmpty()
  @IsUsername()
  username: string;

  @IsNotEmpty()
  @IsEmail()
  email: string;

  @IsNotEmpty()
  @IsStrongPassword()
  password: string;

  @IsNotEmpty()
  @MatchWith('password')
  matchPassword: string;
}