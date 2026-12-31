<script lang="ts" setup>
import type {
  ApiEndpointOption,
  ApiKeyScopeMode,
  ApiScopeRule,
  McpScopeRule,
  McpServerOption,
} from '../api';

import { computed, onMounted, ref } from 'vue';

import { $t } from '@vben/locales';

import { getApiKeyScopeOptionsApi } from '../api';
import McpScopePanel from './mcp-scope-panel.vue';

const scopeMode = defineModel<ApiKeyScopeMode>('scopeMode', { required: true });
const apiScope = defineModel<ApiScopeRule[]>('apiScope', { required: true });
const mcpScope = defineModel<McpScopeRule[]>('mcpScope', { required: true });

const loading = ref(true);
const ready = ref(false);
const activeKey = ref('api');
const apis = ref<ApiEndpointOption[]>([]);
const mcpServers = ref<McpServerOption[]>([]);
const keyword = ref('');
const tag = ref<string>();

function rowKey(rule: ApiScopeRule) {
  return `${rule.method} ${rule.path}`;
}

// 保留自定义路径和暂时未出现在接口目录中的规则
const apiMap = computed(() => {
  const entries = new Map(apis.value.map((api) => [rowKey(api), api]));
  for (const rule of apiScope.value) {
    const key = rowKey(rule);
    if (!entries.has(key)) {
      entries.set(key, {
        ...rule,
        tag: $t('api_key.scope.customRule'),
        summary: $t('api_key.scope.unlisted'),
      });
    }
  }
  return entries;
});

const tagOptions = computed(() => {
  const tags = new Set([...apiMap.value.values()].map((api) => api.tag));
  return [...tags].map((value) => ({ label: value, value }));
});

const filteredApis = computed(() => {
  const search = keyword.value.trim().toLowerCase();
  return [...apiMap.value.values()].filter((api) => {
    if (tag.value && api.tag !== tag.value) return false;
    return [api.path, api.summary, api.tag, api.method].some((value) =>
      value.toLowerCase().includes(search),
    );
  });
});

const columns = [
  { key: 'endpoint', title: $t('api_key.scope.endpoint') },
  { dataIndex: 'tag', title: $t('api_key.scope.group'), width: 180 },
];

const rowSelection = computed(() => ({
  selectedRowKeys: apiScope.value.map(rowKey),
  preserveSelectedRowKeys: true,
  onChange(keys: (number | string)[]) {
    apiScope.value = keys.flatMap((key) => {
      const api = apiMap.value.get(String(key));
      return api ? [{ method: api.method, path: api.path }] : [];
    });
  },
}));

function selectCurrent() {
  const selected = new Map(apiScope.value.map((rule) => [rowKey(rule), rule]));
  for (const api of filteredApis.value) {
    selected.set(rowKey(api), { method: api.method, path: api.path });
  }
  apiScope.value = [...selected.values()];
}

function clearCurrent() {
  const keys = new Set(filteredApis.value.map(rowKey));
  apiScope.value = apiScope.value.filter((rule) => !keys.has(rowKey(rule)));
}

async function loadOptions() {
  loading.value = true;
  try {
    const data = await getApiKeyScopeOptionsApi();
    if (!Array.isArray(data.apis) || !Array.isArray(data.internal_mcps)) return;
    apis.value = data.apis;
    mcpServers.value = data.internal_mcps;
    ready.value = true;
  } catch {
    ready.value = false;
  } finally {
    loading.value = false;
  }
}

onMounted(loadOptions);
defineExpose({ ready });
</script>

<template>
  <div class="space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-3">
        <span class="font-medium">{{ $t('api_key.scope.title') }}</span>
        <a-radio-group
          v-model:value="scopeMode"
          button-style="solid"
          size="small"
        >
          <a-radio-button value="custom">
            {{ $t('api_key.scope.custom') }}
          </a-radio-button>
          <a-radio-button value="all">
            {{ $t('api_key.scope.all') }}
          </a-radio-button>
        </a-radio-group>
      </div>
      <span v-if="scopeMode === 'custom'" class="text-sm text-muted-foreground">
        API {{ apiScope.length }} · MCP {{ mcpScope.length }}
      </span>
    </div>
    <div class="text-sm text-muted-foreground">
      {{ $t('api_key.scope.hint') }}
      <code>Authorization: Bearer &lt;API Key&gt;</code>
    </div>

    <template v-if="scopeMode === 'custom'">
      <div v-if="!loading && !ready" class="flex items-center gap-2">
        <a-alert
          class="flex-1"
          type="error"
          show-icon
          :title="$t('api_key.scope.loadFailed')"
        />
        <a-button @click="loadOptions">
          {{ $t('api_key.scope.retry') }}
        </a-button>
      </div>
      <a-alert
        v-else-if="!apiScope.length && !mcpScope.length"
        type="warning"
        show-icon
        :title="$t('api_key.scope.emptyHint')"
      />
      <a-spin :spinning="loading">
        <a-tabs v-model:active-key="activeKey" size="small">
          <a-tab-pane key="api" :tab="$t('api_key.scope.apis')">
            <div class="mb-2 flex flex-wrap items-center gap-2">
              <a-input
                v-model:value="keyword"
                allow-clear
                class="w-64"
                :placeholder="$t('api_key.scope.search')"
              />
              <a-select
                v-model:value="tag"
                allow-clear
                class="w-44"
                :placeholder="$t('api_key.scope.allGroups')"
                :options="tagOptions"
              />
              <a-button size="small" @click="selectCurrent">
                {{ $t('api_key.scope.selectCurrent') }}
              </a-button>
              <a-button size="small" @click="clearCurrent">
                {{ $t('api_key.scope.clearCurrent') }}
              </a-button>
              <span class="text-sm text-muted-foreground">
                {{ filteredApis.length }} / {{ apiMap.size }}
              </span>
            </div>
            <a-table
              size="small"
              :row-key="rowKey"
              :columns="columns"
              :data-source="filteredApis"
              :pagination="false"
              :row-selection="rowSelection"
              :scroll="{ y: 230 }"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'endpoint'">
                  <a-tag color="blue">{{ record.method }}</a-tag>
                  <code>{{ record.path }}</code>
                  <div
                    v-if="record.summary"
                    class="text-sm text-muted-foreground"
                  >
                    {{ record.summary }}
                  </div>
                </template>
              </template>
            </a-table>
          </a-tab-pane>
          <a-tab-pane key="mcp" :tab="$t('api_key.scope.servers')">
            <McpScopePanel v-model="mcpScope" :servers="mcpServers" />
          </a-tab-pane>
        </a-tabs>
      </a-spin>
    </template>
  </div>
</template>
