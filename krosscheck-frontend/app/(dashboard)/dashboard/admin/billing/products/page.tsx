'use client';

import {
  useEffect,
  useMemo,
  useState,
} from 'react';

import type {
  ElementType,
} from 'react';

import {
  Boxes,
  CheckCircle2,
  Loader2,
  MoreHorizontal,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

import {
  Input,
} from '@/components/ui/input';

import {
  Button,
} from '@/components/ui/button';

import {
  Badge,
} from '@/components/ui/badge';

import {
  subscriptionProductsService,
  type SubscriptionProductDetail,
} from '@/lib/services/subscription-products.service';


export default function ProductsPage() {

  const [
    products,
    setProducts,
  ] =
    useState<
      SubscriptionProductDetail[]
    >([]);

  const [
    loading,
    setLoading,
  ] =
    useState(true);

  const [
    search,
    setSearch,
  ] =
    useState('');

  const [
    status,
    setStatus,
  ] =
    useState('');

  const [
    editorOpen,
    setEditorOpen,
  ] =
    useState(false);

  const [
    editingProduct,
    setEditingProduct,
  ] =
    useState<
      SubscriptionProductDetail | null
    >(null);


  const fetchProducts =
    async () => {
      setLoading(
        true,
      );

      try {
        const result =
          await subscriptionProductsService.getAll();

        setProducts(
          result,
        );
      } catch (error) {
        console.error(
          'Failed to load subscription products:',
          error,
        );
      } finally {
        setLoading(
          false,
        );
      }
    };


  useEffect(
    () => {
      fetchProducts();
    },
    [],
  );


  const filtered =
    useMemo(
      () => {
        const term =
          search
            .trim()
            .toLowerCase();

        return products.filter(
          (product) => {

            if (
              status ===
                'active' &&
              !product.isActive
            ) {
              return false;
            }

            if (
              status ===
                'inactive' &&
              product.isActive
            ) {
              return false;
            }

            if (!term) {
              return true;
            }

            return (
              product.name
                .toLowerCase()
                .includes(
                  term,
                ) ||
              product.key
                .toLowerCase()
                .includes(
                  term,
                ) ||
              product.description
                ?.toLowerCase()
                .includes(
                  term,
                )
            );
          },
        );
      },
      [
        products,
        search,
        status,
      ],
    );


  const activeCount =
    products.filter(
      (product) =>
        product.isActive,
    ).length;


  const planCount =
    products.reduce(
      (
        total,
        product,
      ) =>
        total +
        Number(
          product._count
            ?.plans ||
            product.plans
              ?.length ||
            0,
        ),

      0,
    );


  const handleToggleStatus =
    async (
      product:
        SubscriptionProductDetail,
    ) => {
      try {
        await subscriptionProductsService.setStatus(
          product.id,
          !product.isActive,
        );

        await fetchProducts();
      } catch (error: any) {
        alert(
          error?.response
            ?.data
            ?.message ||
            'Failed to change product status',
        );
      }
    };


  const handleDelete =
    async (
      product:
        SubscriptionProductDetail,
    ) => {

      const confirmed =
        window.confirm(
          `Delete "${product.name}"?\n\nProducts with attached plans cannot be deleted.`,
        );

      if (!confirmed) {
        return;
      }

      try {
        await subscriptionProductsService.remove(
          product.id,
        );

        await fetchProducts();
      } catch (error: any) {
        alert(
          error?.response
            ?.data
            ?.message ||
            'Failed to delete product',
        );
      }
    };


  return (
    <div className="space-y-6">

      {/* HEADER */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <div>

          <h2 className="text-xl font-semibold text-slate-950">
            Subscription Products
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Define what KrossCheck sells. Plans and prices are created underneath products.
          </p>

        </div>


        <div className="flex gap-2">

          <Button
            variant="outline"
            onClick={
              fetchProducts
            }
          >
            <RefreshCw className="mr-2 h-4 w-4" />

            Refresh
          </Button>


          <Button
            onClick={() => {
              setEditingProduct(
                null,
              );

              setEditorOpen(
                true,
              );
            }}
          >
            <Plus className="mr-2 h-4 w-4" />

            New Product
          </Button>

        </div>

      </div>


      {/* METRICS */}

      <div className="grid gap-4 sm:grid-cols-3">

        <ProductMetric
          label="Products"
          value={
            products.length
          }
          icon={
            Boxes
          }
        />

        <ProductMetric
          label="Active"
          value={
            activeCount
          }
          icon={
            CheckCircle2
          }
        />

        <ProductMetric
          label="Plans"
          value={
            planCount
          }
          icon={
            Package
          }
        />

      </div>


      {/* FILTERS */}

      <Card>

        <CardContent className="p-4">

          <div className="grid gap-3 md:grid-cols-[1fr_200px]">

            <div className="relative">

              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

              <Input
                value={
                  search
                }
                onChange={
                  (event) =>
                    setSearch(
                      event.target.value,
                    )
                }
                placeholder="Search product name or key..."
                className="pl-9"
              />

            </div>


            <select
              value={
                status
              }
              onChange={
                (event) =>
                  setStatus(
                    event.target.value,
                  )
              }
              className="h-10 rounded-md border bg-white px-3 text-sm"
            >
              <option value="">
                All statuses
              </option>

              <option value="active">
                Active
              </option>

              <option value="inactive">
                Inactive
              </option>

            </select>

          </div>

        </CardContent>

      </Card>


      {/* PRODUCTS */}

      {loading ? (
        <div className="flex min-h-[350px] items-center justify-center">

          <Loader2 className="h-7 w-7 animate-spin text-slate-400" />

        </div>
      ) : filtered.length ===
        0 ? (
        <Card>

          <CardContent className="py-16 text-center">

            <Package className="mx-auto h-9 w-9 text-slate-300" />

            <p className="mt-3 text-sm font-medium text-slate-700">
              No products found
            </p>

          </CardContent>

        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

          {filtered.map(
            (
              product,
            ) => (
              <ProductCard
                key={
                  product.id
                }
                product={
                  product
                }
                onEdit={() => {
                  setEditingProduct(
                    product,
                  );

                  setEditorOpen(
                    true,
                  );
                }}
                onToggle={() =>
                  handleToggleStatus(
                    product,
                  )
                }
                onDelete={() =>
                  handleDelete(
                    product,
                  )
                }
              />
            ),
          )}

        </div>
      )}


      {editorOpen && (
        <ProductEditor
          product={
            editingProduct
          }
          onClose={() =>
            setEditorOpen(
              false,
            )
          }
          onSaved={
            async () => {
              setEditorOpen(
                false,
              );

              await fetchProducts();
            }
          }
        />
      )}

    </div>
  );
}


function ProductCard({
  product,
  onEdit,
  onToggle,
  onDelete,
}: {
  product:
    SubscriptionProductDetail;

  onEdit:
    () => void;

  onToggle:
    () => void;

  onDelete:
    () => void;
}) {

  const plans =
    product._count
      ?.plans ??
    product.plans
      ?.length ??
    0;

  return (
    <Card className="relative overflow-hidden">

      <CardHeader>

        <div className="flex items-start justify-between gap-3">

          <div className="flex min-w-0 gap-3">

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100">

              <Package className="h-5 w-5 text-slate-600" />

            </div>


            <div className="min-w-0">

              <CardTitle className="truncate text-base">
                {
                  product.name
                }
              </CardTitle>

              <p className="mt-1 break-all font-mono text-xs text-slate-400">
                {
                  product.key
                }
              </p>

            </div>

          </div>


          <Badge
            variant="outline"
            className={
              product.isActive
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-slate-100 text-slate-500'
            }
          >
            {product.isActive
              ? 'Active'
              : 'Inactive'}
          </Badge>

        </div>

      </CardHeader>


      <CardContent>

        <p className="min-h-[40px] text-sm leading-6 text-slate-500">
          {product.description ||
            'No description provided.'}
        </p>


        <div className="mt-5 flex items-center justify-between border-t pt-4">

          <div>

            <p className="text-xs text-slate-400">
              Plans
            </p>

            <p className="mt-1 text-lg font-semibold text-slate-950">
              {plans}
            </p>

          </div>


          <div className="flex gap-2">

            <Button
              variant="outline"
              size="sm"
              onClick={
                onEdit
              }
            >
              <Pencil className="mr-1 h-3.5 w-3.5" />

              Edit
            </Button>


            <Button
              variant="outline"
              size="sm"
              onClick={
                onToggle
              }
            >
              {product.isActive ? (
                <>
                  <XCircle className="mr-1 h-3.5 w-3.5" />
                  Disable
                </>
              ) : (
                <>
                  <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                  Enable
                </>
              )}
            </Button>


            <Button
              variant="ghost"
              size="sm"
              onClick={
                onDelete
              }
            >
              <Trash2 className="h-4 w-4 text-rose-500" />
            </Button>

          </div>

        </div>

      </CardContent>

    </Card>
  );
}


function ProductEditor({
  product,
  onClose,
  onSaved,
}: {
  product:
    SubscriptionProductDetail | null;

  onClose:
    () => void;

  onSaved:
    () => Promise<void>;
}) {

  const [
    name,
    setName,
  ] =
    useState(
      product?.name ||
        '',
    );

  const [
    key,
    setKey,
  ] =
    useState(
      product?.key ||
        '',
    );

  const [
    description,
    setDescription,
  ] =
    useState(
      product
        ?.description ||
        '',
    );

  const [
    saving,
    setSaving,
  ] =
    useState(false);


  const handleSave =
    async () => {

      if (
        !name.trim()
      ) {
        alert(
          'Product name is required.',
        );

        return;
      }

      if (
        !product &&
        !key.trim()
      ) {
        alert(
          'Product key is required.',
        );

        return;
      }

      setSaving(
        true,
      );

      try {

        if (product) {

          await subscriptionProductsService.update(
            product.id,
            {
              name:
                name.trim(),

              description:
                description.trim() ||
                undefined,
            },
          );

        } else {

          await subscriptionProductsService.create({
            name:
              name.trim(),

            key:
              key
                .trim()
                .toUpperCase()
                .replace(
                  /[^A-Z0-9]+/g,
                  '_',
                )
                .replace(
                  /^_+|_+$/g,
                  '',
                ),

            description:
              description.trim() ||
              undefined,

            isActive:
              true,
          });

        }

        await onSaved();

      } catch (error: any) {

        alert(
          error?.response
            ?.data
            ?.message ||
            'Failed to save product',
        );

      } finally {

        setSaving(
          false,
        );

      }
    };


  return (
    <div className="fixed inset-0 z-50">

      <div
        className="absolute inset-0 bg-black/40"
        onClick={
          saving
            ? undefined
            : onClose
        }
      />


      <div className="absolute right-0 top-0 h-full w-full max-w-lg overflow-y-auto bg-white shadow-2xl">

        <div className="border-b p-6">

          <h3 className="text-lg font-semibold text-slate-950">
            {product
              ? 'Edit Product'
              : 'Create Product'}
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Products define what is being sold. Pricing is configured through plans.
          </p>

        </div>


        <div className="space-y-5 p-6">

          <div>

            <label className="mb-2 block text-sm font-medium">
              Product Name
            </label>

            <Input
              value={
                name
              }
              onChange={
                (event) =>
                  setName(
                    event.target.value,
                  )
              }
              placeholder="CBT Sector Access"
            />

          </div>


          <div>

            <label className="mb-2 block text-sm font-medium">
              Product Key
            </label>

            <Input
              value={
                key
              }
              disabled={
                Boolean(
                  product,
                )
              }
              onChange={
                (event) =>
                  setKey(
                    event.target.value,
                  )
              }
              placeholder="CBT_SECTOR_ACCESS"
            />

            <p className="mt-2 text-xs text-slate-500">
              The key is permanent after creation because application logic may reference it.
            </p>

          </div>


          <div>

            <label className="mb-2 block text-sm font-medium">
              Description
            </label>

            <textarea
              value={
                description
              }
              onChange={
                (event) =>
                  setDescription(
                    event.target.value,
                  )
              }
              rows={5}
              className="w-full resize-none rounded-md border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-slate-200"
              placeholder="Subscription access to premium CBT sectors and practice resources."
            />

          </div>

        </div>


        <div className="sticky bottom-0 flex justify-end gap-2 border-t bg-white p-6">

          <Button
            variant="outline"
            disabled={
              saving
            }
            onClick={
              onClose
            }
          >
            Cancel
          </Button>


          <Button
            disabled={
              saving
            }
            onClick={
              handleSave
            }
          >

            {saving && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}

            {product
              ? 'Save Changes'
              : 'Create Product'}

          </Button>

        </div>

      </div>
    </div>
  );
}


function ProductMetric({
  label,
  value,
  icon: Icon,
}: {
  label:
    string;

  value:
    string | number;

  icon: ElementType;
}) {
  return (
    <Card>

      <CardContent className="p-5">

        <div className="flex justify-between">

          <div>

            <p className="text-sm text-slate-500">
              {label}
            </p>

            <p className="mt-2 text-2xl font-bold text-slate-950">
              {value}
            </p>

          </div>


          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100">

            <Icon className="h-5 w-5 text-slate-600" />

          </div>

        </div>

      </CardContent>

    </Card>
  );
}