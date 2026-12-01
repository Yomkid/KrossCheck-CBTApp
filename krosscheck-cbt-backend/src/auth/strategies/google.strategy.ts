// src/auth/strategies/google.strategy.ts

import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import {
  Strategy,
  StrategyOptions,
  VerifyCallback,
  Profile,
} from 'passport-google-oauth20';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth.service';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google', 5) {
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
    params: any,
    profile: Profile,
    done: VerifyCallback,
  ): Promise<any> {
    try {
      const { id, emails, name, photos } = profile;

      // Ensure Google returned an email address.
      if (!emails || emails.length === 0 || !emails[0].value) {
        return done(new Error('No email returned from Google'), undefined);
      }

      // Only accept email addresses Google has explicitly verified.
      const googleProfile = profile as Profile & {
        _json: {
          email_verified?: boolean;
        };
      };

      if (googleProfile._json?.email_verified !== true) {
        return done(
          new Error('Google email address has not been verified'),
          undefined,
        );
      }

      const user = await this.authService.validateOAuthUser({
        googleId: id,
        email: emails[0].value.trim().toLowerCase(),
        firstName: name?.givenName ?? '',
        lastName: name?.familyName ?? '',
        avatar: photos?.[0]?.value,
        emailVerified: true,
      });

      return done(null, user);
    } catch (error) {
      return done(
        error instanceof Error
          ? error
          : new Error('Google authentication failed'),
        undefined,
      );
    }
  }
}
