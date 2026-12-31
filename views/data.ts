import type { ApiKeyResult } from '../api';

import type { VbenFormSchema } from '#/adapter/form';
import type { OnActionClickFn, VxeGridProps } from '#/adapter/vxe-table';

import { $t } from '@vben/locales';

import { message } from 'antdv-next';
import dayjs from 'dayjs';

import { DictEnum, getDictOptions } from '#/utils/dict';

import { updateApiKeyStatusApi } from '../api';

export const querySchema: VbenFormSchema[] = [
  {
    component: 'Input',
    fieldName: 'name',
    label: $t('api_key.name'),
  },
  {
    component: 'Select',
    componentProps: {
      allowClear: true,
      options: getDictOptions(DictEnum.SYS_STATUS),
    },
    fieldName: 'status',
    label: $t('common.form.status'),
  },
];

export function useColumns(
  canEdit: boolean,
  canDelete: boolean,
  onActionClick: OnActionClickFn<ApiKeyResult>,
): VxeGridProps['columns'] {
  return [
    {
      field: 'seq',
      title: $t('common.table.id'),
      type: 'seq',
      width: 50,
    },
    { field: 'name', title: $t('api_key.name'), minWidth: 150 },
    {
      field: 'key',
      title: $t('api_key.maskedKey'),
      minWidth: 200,
      align: 'center',
      slots: { default: 'key' },
    },
    {
      field: 'scope_mode',
      title: $t('api_key.scope.title'),
      minWidth: 210,
      slots: { default: 'scope' },
    },
    {
      field: 'status',
      title: $t('common.form.status'),
      width: 100,
      cellRender: {
        name: 'CellSwitch',
        attrs: {
          async beforeChange(_checked: number, row: ApiKeyResult) {
            if (!canEdit) return false;
            await updateApiKeyStatusApi(row.id);
            message.success($t('ui.actionMessage.operationSuccess'));
          },
        },
        props: { disabled: !canEdit },
      },
    },
    {
      field: 'call_count',
      title: $t('api_key.callCount'),
      width: 100,
      align: 'right',
      formatter: ({ cellValue }) => cellValue ?? 0,
    },
    {
      field: 'last_used_time',
      title: $t('api_key.lastUsed'),
      width: 168,
      formatter: ({ cellValue }) => cellValue || '-',
    },
    {
      field: 'expire_time',
      title: $t('api_key.expiresAt'),
      width: 168,
      formatter: ({ cellValue }) => cellValue || $t('api_key.neverExpires'),
    },
    {
      field: 'operation',
      title: $t('common.table.operation'),
      align: 'center',
      fixed: 'right',
      width: 165,
      cellRender: {
        attrs: {
          nameField: 'name',
          nameTitle: 'API Key',
          onClick: onActionClick,
        },
        name: 'CellOperation',
        options: [
          { code: 'edit', show: canEdit },
          { code: 'logs', text: $t('api_key.log.action') },
          { code: 'delete', show: canDelete },
        ],
      },
    },
  ];
}

export const schema: VbenFormSchema[] = [
  {
    component: 'Input',
    fieldName: 'name',
    label: $t('api_key.name'),
    rules: 'required',
  },
  {
    component: 'RadioGroup',
    componentProps: {
      buttonStyle: 'solid',
      options: getDictOptions(DictEnum.SYS_STATUS),
      optionType: 'button',
    },
    defaultValue: 1,
    fieldName: 'status',
    label: $t('common.form.status'),
    rules: 'required',
  },
  {
    component: 'Switch',
    defaultValue: true,
    fieldName: 'never_expires',
    label: $t('api_key.neverExpires'),
  },
  {
    component: 'DatePicker',
    componentProps: {
      class: 'w-full',
      format: 'YYYY-MM-DD HH:mm:ss',
      presets: [7, 30, 90, 180].map((days) => ({
        label: $t('api_key.days', [days]),
        value: () => dayjs().add(days, 'day'),
      })),
      showTime: true,
      valueFormat: 'YYYY-MM-DD HH:mm:ss',
    },
    dependencies: {
      required: (values) => !values.never_expires,
      show: (values) => !values.never_expires,
      triggerFields: ['never_expires'],
    },
    fieldName: 'expire_time',
    label: $t('api_key.expiresAt'),
  },
  {
    component: 'Textarea',
    formItemClass: 'md:col-span-2',
    fieldName: 'remark',
    label: $t('common.table.mark'),
  },
];

export const logQuerySchema: VbenFormSchema[] = [
  {
    component: 'Input',
    componentProps: {
      placeholder: $t('api_key.log.search'),
    },
    fieldName: 'keyword',
    label: $t('api_key.log.keyword'),
  },
  {
    component: 'Select',
    componentProps: {
      allowClear: true,
      options: [
        { label: 'API', value: 'api' },
        { label: 'MCP', value: 'internal_mcp' },
      ],
    },
    fieldName: 'category',
    label: $t('api_key.log.category'),
  },
  {
    component: 'Select',
    componentProps: {
      allowClear: true,
      options: [
        { label: $t('log.opera.success'), value: 1 },
        { label: $t('api_key.log.failedOrDenied'), value: 0 },
      ],
    },
    fieldName: 'status',
    label: $t('api_key.log.result'),
  },
];

export const logColumns: VxeGridProps['columns'] = [
  { field: 'created_time', title: $t('log.opera.operaTime'), width: 168 },
  { field: 'key_name', title: $t('api_key.name'), minWidth: 130 },
  {
    field: 'category',
    title: $t('api_key.log.category'),
    width: 96,
    cellRender: {
      name: 'CellTag',
      options: [
        { color: 'blue', label: 'API', value: 'api' },
        { color: 'green', label: 'MCP', value: 'internal_mcp' },
      ],
    },
  },
  {
    field: 'path',
    title: $t('log.opera.path'),
    minWidth: 220,
    slots: { default: 'path' },
  },
  {
    field: 'status',
    title: $t('api_key.log.result'),
    width: 110,
    slots: { default: 'status' },
  },
  { field: 'status_code', title: $t('log.opera.code'), width: 110 },
  {
    field: 'cost_time',
    title: $t('log.opera.costTime'),
    width: 125,
    formatter: ({ cellValue }) => Number(cellValue).toFixed(2),
  },
  {
    field: 'msg',
    title: $t('log.msg'),
    minWidth: 170,
    showOverflow: 'tooltip',
    formatter: ({ row }) =>
      row.msg ||
      $t(row.status === 1 ? 'log.opera.success' : 'log.opera.failed'),
  },
];
