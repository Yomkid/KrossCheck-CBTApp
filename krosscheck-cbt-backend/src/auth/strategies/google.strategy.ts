// src/auth/strategies/google.strategy.ts
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, StrategyOptions, VerifyCallback, Profile } from 'passport-google-oauth20';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth.service';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google', 5) { // 👈 Add '5' here
  constructor(
    private config: ConfigService,
    private authService: AuthService,
  ) {
    const options: StrategyOptions = {
      clientID: config.get<string>('GOOGLE_CLIENT_ID')!,
      clientSecret: config.get<string>('GOOGLE_CLIENT_SECRET')!,
      callbackURL: config.get<string>('GOOGLE_CALLBACK_URL')!,
      scope: ['email', 'profile'],
    };
    super(options);
  }

  async validate(
    accessToken: string,
    refreshToken: string,
    params: any,          // 👈 Google callback parameters (new)
    profile: Profile,     // 👈 Now this will correctly hold the profile
    done: VerifyCallback,
  ): Promise<any> {
    const { id, emails, name, photos } = profile;

    if (!emails || emails.length === 0) {
      return done(new Error('No email returned from Google'), undefined);
    }

    const user = await this.authService.validateOAuthUser({
      googleId: id,
      email: emails[0].value,
      firstName: name?.givenName ?? '',
      lastName: name?.familyName ?? '',
      avatar: photos?.[0]?.value,
    });

    done(null, user);
  }
}