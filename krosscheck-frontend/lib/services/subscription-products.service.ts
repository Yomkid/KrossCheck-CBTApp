import apiClient from '@/lib/api/client';

import type {
  SubscriptionProduct,
} from '@/types/plans';


export interface SubscriptionProductDetail
  extends SubscriptionProduct {
  plans?: any[];

  _count?: {
    plans: number;
  };
}


export interface CreateSubscriptionProductInput {
  name: string;

  key: string;

  description?: string;

  isActive?: boolean;
}


export interface UpdateSubscriptionProductInput {
  name?: string;

  description?: string;
}


class SubscriptionProductsService {

  async getAll(
    options?: {
      isActive?: boolean;
      search?: string;
    },
  ): Promise<SubscriptionProductDetail[]> {
    const {
      data,
    } =
      await apiClient.get(
        '/subscription-products',
        {
          params:
            options,

          withCredentials:
            true,
        },
      );

    return data;
  }


  async getById(
    id: string,
  ): Promise<SubscriptionProductDetail> {
    const {
      data,
    } =
      await apiClient.get(
        `/subscription-products/${id}`,
        {
          withCredentials:
            true,
        },
      );

    return data;
  }


  async create(
    payload:
      CreateSubscriptionProductInput,
  ): Promise<SubscriptionProductDetail> {
    const {
      data,
    } =
      await apiClient.post(
        '/subscription-products',

        payload,

        {
          withCredentials:
            true,
        },
      );

    return data;
  }


  async update(
    id: string,

    payload:
      UpdateSubscriptionProductInput,
  ): Promise<SubscriptionProductDetail> {
    const {
      data,
    } =
      await apiClient.patch(
        `/subscription-products/${id}`,

        payload,

        {
          withCredentials:
            true,
        },
      );

    return data;
  }


  async setStatus(
    id: string,
    isActive: boolean,
  ): Promise<SubscriptionProductDetail> {
    const {
      data,
    } =
      await apiClient.patch(
        `/subscription-products/${id}/status`,

        {
          isActive,
        },

        {
          withCredentials:
            true,
        },
      );

    return data;
  }


  async remove(
    id: string,
  ) {
    const {
      data,
    } =
      await apiClient.delete(
        `/subscription-products/${id}`,
        {
          withCredentials:
            true,
        },
      );

    return data;
  }
}


export const subscriptionProductsService =
  new SubscriptionProductsService();