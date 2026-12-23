import { IsEmail, IsString, Length, Matches, MaxLength } from "class-validator";

export class RegisterDto {
  @IsEmail({}, { message: "Invalid email address" })
  @MaxLength(32, { message: "Email must be at most 32 characters" })
  email!: string;

  @IsString()
  @Length(3, 32, { message: "Username must be 3-32 characters" })
  @Matches(/^[A-Za-z0-9_.-]+$/, {
    message: "Username may contain only letters, digits, _ . -",
  })
  username!: string;

  @IsString()
  @Length(8, 72, { message: "Password must be 8-72 characters" })
  password!: string;
}

export class LoginDto {
  @IsString()
  @MaxLength(32)
  username!: string;

  @IsString()
  @MaxLength(72)
  password!: string;
}
