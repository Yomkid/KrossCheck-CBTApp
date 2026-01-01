import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { AxiosResponse } from 'axios';

@Injectable()
export class VtpassService {
  constructor(private http: HttpService) {}

  private headers = {
    'api-key': process.env.VTPASS_PUBLIC_KEY,
    'secret-key': process.env.VTPASS_SECRET_KEY,
    'Content-Type': 'application/json',
  };

  async getVariations() {
    const url = `${process.env.VTPASS_BASE_URL}/service-variations?serviceID=jamb`;
    const res = await firstValueFrom(this.http.get<any>(url, { headers: this.headers })) as AxiosResponse<any>;
    return res.data;
  }

  async verifyProfileCode(profileCode: string) {
    const url = `${process.env.VTPASS_BASE_URL}/merchant-verify`;
    const body = {
      serviceID: 'jamb',
      billersCode: profileCode,
    };

    const res = await firstValueFrom(this.http.post<any>(url, body, { headers: this.headers })) as AxiosResponse<any>;
    return res.data;
  }

  async purchasePin(requestId: string, profileCode: string, variationCode: string, amount: number, phone: string) {
    const url = `${process.env.VTPASS_BASE_URL}/pay`;
    const body = {
      request_id: requestId,
      serviceID: 'jamb',
      billersCode: profileCode,
      variation_code: variationCode,
      amount,
      phone,
    };

    const res = await firstValueFrom(this.http.post<any>(url, body, { headers: this.headers })) as AxiosResponse<any>;
    return res.data;
  }

  async requery(requestId: string) {
    const url = `${process.env.VTPASS_BASE_URL}/requery`;
    const body = { request_id: requestId };

    const res = await firstValueFrom(this.http.post<any>(url, body, { headers: this.headers })) as AxiosResponse<any>;
    return res.data;
  }
}
