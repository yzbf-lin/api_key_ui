<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';

import type {
  ApiKeyId,
  ApiKeyResult,
  ApiKeyScopeMode,
  ApiScopeRule,
  CreateApiKeyParams,
  McpScopeRule,
} from '../api';

import type {
  OnActionClickParams,
  VxeTableGridOptions,
} from '#/adapter/vxe-table';

import { computed, ref } from 'vue';

import { useAccess } from '@vben/access';
import { Page, useVbenDrawer, useVbenModal, VbenButton } from '@vben/common-ui';
import { MaterialSymbolsAdd } from '@vben/icons';
import { $t } from '@vben/locales';

import { useClipboard } from '@vueuse/core';
import { message } from 'antdv-next';

import { useVbenForm } from '#/adapter/form';
import { useVbenVxeGrid } from '#/adapter/vxe-table';

import {
  createApiKeyApi,
  deleteApiKeyApi,
  getApiKeyListApi,
  updateApiKeyApi,
} from '../api';
import { querySchema, schema, useColumns } from './data';
import LogDrawer from './log-drawer.vue';
import ScopePicker from './scope-picker.vue';

const { hasAccessByCodes } = useAccess();
const canAdd = hasAccessByCodes(['sys:apikey:add']);
const canEdit = hasAccessByCodes(['sys:apikey:edit']);
const canDelete = hasAccessByCodes(['sys:apikey:del']);

const formOptions: VbenFormProps = {
  collapsed: true,
  showCollapseButton: true,
  submitButtonOptions: {
    content: $t('common.form.query'),
  },
  schema: querySchema,
};

const gridOptions: VxeTableGridOptions<ApiKeyResult> = {
  rowConfig: { keyField: 'id' },
  height: 'auto',
  toolbarConfig: {
    refresh: true,
    refreshOptions: { code: 'query' },
    custom: true,
    zoom: true,
    search: true,
  },
  columns: useColumns(canEdit, canDelete, onActionClick),
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        return await getApiKeyListApi({
          page: page.currentPage,
          size: page.pageSize,
          ...formValues,
        });
      },
    },
  },
};

const [Grid, gridApi] = useVbenVxeGrid({ formOptions, gridOptions });

async function onActionClick({ code, row }: OnActionClickParams<ApiKeyResult>) {
  switch (code) {
    case 'delete': {
      if (!canDelete) return;
      await deleteApiKeyApi([row.id]);
      message.success({
        content: $t('ui.actionMessage.deleteSuccess', [row.name]),
        key: 'action_process_msg',
      });
      onRefresh();
      break;
    }
    case 'edit': {
      if (canEdit) modalApi.setData(row).open();
      break;
    }
    case 'logs': {
      drawerApi.setData(row).open();
      break;
    }
  }
}

function onRefresh() {
  gridApi.query();
}

const [Form, formApi] = useVbenForm({
  wrapperClass: 'md:grid-cols-2',
  layout: 'vertical',
  showDefaultActions: false,
  schema,
  handleValuesChange(values, fieldsChanged) {
    if (
      fieldsChanged.includes('never_expires') &&
      values.never_expires &&
      values.expire_time
    ) {
      void formApi.setValues({ expire_time: undefined });
    }
  },
});

interface ApiKeyFormValues {
  name: string;
  status: number;
  remark?: string;
  never_expires: boolean;
  expire_time?: string;
}

const editingId = ref<ApiKeyId>();
const scopeMode = ref<ApiKeyScopeMode>('custom');
const apiScope = ref<ApiScopeRule[]>([]);
const mcpScope = ref<McpScopeRule[]>([]);
const scopePicker = ref<InstanceType<typeof ScopePicker>>();

const modalTitle = computed(() => {
  return editingId.value === undefined
    ? $t('ui.actionTitle.create', ['API Key'])
    : $t('ui.actionTitle.edit', ['API Key']);
});

const scopeUnavailable = computed(
  () => scopeMode.value === 'custom' && !scopePicker.value?.ready,
);

const [Modal, modalApi] = useVbenModal({
  destroyOnClose: true,
  class: 'w-full max-w-5xl md:w-4/5',
  async onConfirm() {
    const id = editingId.value;
    if (scopeUnavailable.value || (id === undefined ? !canAdd : !canEdit)) {
      return;
    }
    const { valid } = await formApi.validate();
    if (!valid) return;

    modalApi.lock();
    try {
      const values = await formApi.getValues<ApiKeyFormValues>();
      const data: CreateApiKeyParams = {
        name: values.name.trim(),
        status: values.status,
        remark: values.remark ?? '',
        expire_time: values.never_expires ? null : values.expire_time,
        scope_mode: scopeMode.value,
        api_scope: apiScope.value,
        mcp_scope: mcpScope.value,
      };
      if (id === undefined) {
        const created = await createApiKeyApi(data);
        createdApiKey.value = created.key;
      } else {
        await updateApiKeyApi(id, data);
        message.success($t('ui.actionMessage.operationSuccess'));
      }
      await modalApi.close();
      if (id === undefined) secretModalApi.open();
      onRefresh();
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen) {
    if (isOpen) {
      const data = modalApi.getData<Partial<ApiKeyResult>>();
      editingId.value = data.id;
      scopeMode.value = data.scope_mode ?? 'custom';
      apiScope.value = (data.api_scope ?? []).map(({ method, path }) => ({
        method,
        path,
      }));
      mcpScope.value = (data.mcp_scope ?? []).map((rule) => ({
        ...rule,
        tools: [...rule.tools],
      }));
      await formApi.resetForm();
      if (data.id !== undefined) {
        await formApi.setValues({
          name: data.name,
          status: data.status,
          remark: data.remark ?? undefined,
          expire_time: data.expire_time ?? undefined,
          never_expires: !data.expire_time,
        });
      }
    }
  },
});

const [Drawer, drawerApi] = useVbenDrawer({
  connectedComponent: LogDrawer,
});

const { copy } = useClipboard({ legacy: true });
const createdApiKey = ref('');

const [SecretModal, secretModalApi] = useVbenModal({
  title: $t('api_key.secret.title'),
  class: 'w-full max-w-lg',
  destroyOnClose: true,
  footer: false,
  onOpenChange(isOpen) {
    if (!isOpen) createdApiKey.value = '';
  },
});

async function copyApiKeyValue() {
  if (!createdApiKey.value) return;
  try {
    await copy(createdApiKey.value);
    message.success($t('api_key.secret.copied'));
  } catch {
    message.warning($t('api_key.secret.copyFailed'));
  }
}
</script>

<template>
  <Page auto-content-height>
    <Grid>
      <template #toolbar-actions>
        <VbenButton @click="() => drawerApi.setData(null).open()">
          {{ $t('api_key.log.title') }}
        </VbenButton>
        <VbenButton
          class="ml-2"
          :disabled="!canAdd"
          @click="() => modalApi.setData(null).open()"
        >
          <MaterialSymbolsAdd class="size-5" />
          {{ $t('api_key.add') }}
        </VbenButton>
      </template>
      <template #key="{ row }">
        <a-tag color="success" class="font-mono">{{ row.key }}</a-tag>
      </template>
      <template #scope="{ row }">
        <div
          :class="{ 'cursor-pointer': canEdit }"
          :title="canEdit ? $t('api_key.scope.edit') : undefined"
          @click="onActionClick({ code: 'edit', row })"
        >
          <template v-if="row.scope_mode === 'custom'">
            <a-tag
              v-if="!row.api_scope?.length && !row.mcp_scope?.length"
              color="orange"
            >
              {{ $t('api_key.scope.empty') }}
            </a-tag>
            <template v-else>
              <a-tag color="blue">API {{ row.api_scope?.length ?? 0 }}</a-tag>
              <a-tag color="green">MCP {{ row.mcp_scope?.length ?? 0 }}</a-tag>
            </template>
          </template>
          <a-tag v-else>{{ $t('api_key.scope.all') }}</a-tag>
        </div>
      </template>
    </Grid>

    <Modal :title="modalTitle" :confirm-disabled="scopeUnavailable">
      <Form />
      <ScopePicker
        ref="scopePicker"
        v-model:scope-mode="scopeMode"
        v-model:api-scope="apiScope"
        v-model:mcp-scope="mcpScope"
      />
    </Modal>
    <Drawer />
    <SecretModal>
      <a-alert
        type="warning"
        show-icon
        class="mb-3"
        :title="$t('api_key.secret.warning')"
      />
      <a-input-password :value="createdApiKey" readonly class="font-mono" />
      <div class="mt-3 flex justify-end">
        <VbenButton @click="copyApiKeyValue">
          {{ $t('api_key.secret.copy') }}
        </VbenButton>
      </div>
    </SecretModal>
  </Page>
</template>
