<script lang="ts" setup>
import type { VbenFormProps } from '@vben/common-ui';

import type { ApiKeyId, ApiKeyLogResult, ApiKeyResult } from '../api';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { useVbenVxeGrid } from '#/adapter/vxe-table';

import { getApiKeyLogListApi } from '../api';
import { logColumns, logQuerySchema } from './data';

const apiKeyId = ref<ApiKeyId>();

const [Drawer, drawerApi] = useVbenDrawer({
  destroyOnClose: true,
  footer: false,
  class: 'w-full md:w-4/5',
  onOpenChange(isOpen) {
    if (isOpen) {
      const data = drawerApi.getData<Partial<ApiKeyResult>>();
      apiKeyId.value = data.id;
      drawerApi.setState({
        title:
          data.id === undefined
            ? $t('api_key.log.title')
            : $t('api_key.log.keyTitle', [data.name, data.key]),
      });
    }
  },
});

const formOptions: VbenFormProps = {
  showCollapseButton: false,
  submitButtonOptions: {
    content: $t('common.form.query'),
  },
  schema: logQuerySchema,
};

const gridOptions: VxeTableGridOptions<ApiKeyLogResult> = {
  rowConfig: { keyField: 'id' },
  height: 'auto',
  toolbarConfig: {
    refresh: true,
    refreshOptions: { code: 'query' },
    custom: true,
    zoom: true,
    search: true,
  },
  columns: logColumns,
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        return await getApiKeyLogListApi({
          page: page.currentPage,
          size: page.pageSize,
          ...formValues,
          api_key_id: apiKeyId.value,
          keyword: formValues?.keyword?.trim() || undefined,
        });
      },
    },
  },
};

const [Grid] = useVbenVxeGrid({ formOptions, gridOptions });
</script>

<template>
  <Drawer>
    <Grid>
      <template #path="{ row }">
        <div class="truncate font-mono" :title="row.path">
          {{ row.method }} {{ row.path }}
        </div>
        <div
          v-if="row.tool_name"
          class="truncate text-muted-foreground"
          :title="row.tool_name"
        >
          {{ row.tool_name }}
        </div>
      </template>
      <template #status="{ row }">
        <a-tag v-if="row.status === 1" color="success">
          {{ $t('log.opera.success') }}
        </a-tag>
        <a-tag v-else-if="row.status_code === 403" color="warning">
          {{ $t('api_key.log.denied') }}
        </a-tag>
        <a-tag v-else color="error">{{ $t('log.opera.failed') }}</a-tag>
      </template>
    </Grid>
  </Drawer>
</template>
