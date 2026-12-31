<script setup lang="ts">
import type { ApiEndpointOption, ApiScopeRule, McpScopeRule, McpServerOption } from '../api';

import { computed, onMounted, ref } from 'vue';

import { getApiKeyScopeOptionsApi } from '../api';
import McpScopePanel from './mcp-scope-panel.vue';

const scopeMode = defineModel<string>('scopeMode', { required: true });
const apiScope = defineModel<ApiScopeRule[]>('apiScope', { required: true });
const mcpScope = defineModel<McpScopeRule[]>('mcpScope', { required: true });

const loading = ref(false);
const activeTab = ref('api');
const apis = ref<ApiEndpointOption[]>([]);
const mcpServers = ref<McpServerOption[]>([]);

const apiKeyword = ref('');
const apiTag = ref<string | undefined>(undefined);

const tagOptions = computed(() => {
  const tags = [...new Set(apis.value.map((a) => a.tag))];
  return tags.map((t) => ({ label: t, value: t }));
});

function rowKey(r: { method: string; path: string }) {
  return `${r.method} ${r.path}`;
}

const apiRowMap = computed(() => {
  const map = new Map<string, ApiScopeRule>();
  for (const a of apis.value) {
    map.set(rowKey(a), { method: a.method, path: a.path });
  }
  for (const r of apiScope.value) {
    map.set(rowKey(r), { method: r.method, path: r.path });
  }
  return map;
});

const tableApis = computed(() => {
  const known = new Set(apis.value.map((a) => rowKey(a)));
  const extras = apiScope.value
    .filter((r) => !known.has(rowKey(r)))
    .map((r) => ({
      method: r.method,
      path: r.path,
      tag: '自定义规则',
      summary: '目录外规则',
    }));
  const kw = apiKeyword.value.trim().toLowerCase();
  return [...apis.value, ...extras].filter((a) => {
    if (apiTag.value && a.tag !== apiTag.value) return false;
    if (!kw) return true;
    return (
      a.path.toLowerCase().includes(kw) ||
      a.summary.toLowerCase().includes(kw) ||
      a.tag.toLowerCase().includes(kw) ||
      a.method.toLowerCase().includes(kw)
    );
  });
});

const apiRowSelection = computed(() => ({
  selectedRowKeys: apiScope.value.map((r) => rowKey(r)),
  preserveSelectedRowKeys: true,
  onChange: (keys: (number | string)[]) => {
    apiScope.value = keys.map(String).flatMap((k) => {
      const rule = apiRowMap.value.get(k);
      return rule ? [rule] : [];
    });
  },
}));

const apiColumns = [
  { key: 'endpoint', title: '接口（方法 + 路径模板）' },
  { dataIndex: 'tag', key: 'tag', title: '分组', width: 180 },
];

function selectCurrent() {
  const merged = new Map<string, ApiScopeRule>();
  for (const r of apiScope.value) merged.set(rowKey(r), r);
  for (const a of tableApis.value) {
    merged.set(rowKey(a), { method: a.method, path: a.path });
  }
  apiScope.value = [...merged.values()];
}

function clearCurrent() {
  const removeKeys = new Set(tableApis.value.map((a) => rowKey(a)));
  apiScope.value = apiScope.value.filter((r) => !removeKeys.has(rowKey(r)));
}

onMounted(async () => {
  loading.value = true;
  try {
    const data = await getApiKeyScopeOptionsApi();
    apis.value = data.apis || [];
    mcpServers.value = data.internal_mcps || [];
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="mt-2 space-y-3 rounded-lg border border-gray-200 p-3 dark:border-gray-700">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-3">
        <span class="text-sm font-medium">权限范围</span>
        <a-radio-group v-model:value="scopeMode" button-style="solid" size="small">
          <a-radio-button value="custom">自定义白名单</a-radio-button>
          <a-radio-button value="all">不限制（全部放行）</a-radio-button>
        </a-radio-group>
      </div>
      <span
        v-if="scopeMode === 'custom'"
        class="font-mono text-xs text-muted-foreground"
      >
        API {{ apiScope.length }} 项 · MCP {{ mcpScope.length }} 个服务
      </span>
    </div>

    <p class="m-0 text-xs text-muted-foreground">
      与数据权限同理：白名单只收窄本 Key 可访问的接口与 MCP 工具，放行后仍叠加 Key
      归属用户自身的菜单权限（RBAC）和角色数据权限（行级范围）。外部 MCP 客户端也可直接用
      <code class="font-mono">Authorization: Bearer &lt;API Key&gt;</code> 连接下方 MCP 端点。
    </p>

    <template v-if="scopeMode === 'custom'">
      <a-alert
        v-if="apiScope.length === 0 && mcpScope.length === 0"
        type="warning"
        show-icon
        message="白名单当前为空：保存后该 Key 调用任何 REST 接口或 MCP 都会被拒绝（403）。"
      />
      <a-spin :spinning="loading">
        <a-tabs v-model:active-key="activeTab" size="small">
          <a-tab-pane key="api">
            <template #tab>API 接口 ({{ apiScope.length }})</template>
            <div class="space-y-2">
              <div class="flex flex-wrap items-center gap-2">
                <a-input-search
                  v-model:value="apiKeyword"
                  allow-clear
                  style="width: 260px"
                  placeholder="搜索路径 / 摘要 / 分组"
                />
                <a-select
                  v-model:value="apiTag"
                  allow-clear
                  style="width: 180px"
                  placeholder="全部分组"
                  :options="tagOptions"
                />
                <a-button size="small" @click="selectCurrent">全选当前</a-button>
                <a-button size="small" @click="clearCurrent">清空当前</a-button>
                <span class="text-xs text-muted-foreground">
                  显示 {{ tableApis.length }} / {{ apis.length }} 个接口
                </span>
              </div>
              <a-table
                size="small"
                row-key="key"
                :columns="apiColumns"
                :data-source="tableApis.map((a) => ({ ...a, key: rowKey(a) }))"
                :pagination="false"
                :row-selection="apiRowSelection"
                :scroll="{ y: 230 }"
              >
                <template #bodyCell="{ column, record }">
                  <template v-if="column.key === 'endpoint'">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <a-tag color="blue" class="mb-0 font-mono text-xs">
                        {{ record.method }}
                      </a-tag>
                      <code class="font-mono text-xs">{{ record.path }}</code>
                    </div>
                    <div
                      v-if="record.summary"
                      class="mt-0.5 text-xs text-muted-foreground"
                    >
                      {{ record.summary }}
                    </div>
                  </template>
                  <template v-else-if="column.key === 'tag'">
                    <span class="text-xs">{{ record.tag }}</span>
                  </template>
                </template>
              </a-table>
            </div>
          </a-tab-pane>

          <a-tab-pane key="mcp">
            <template #tab>MCP 服务 ({{ mcpScope.length }})</template>
            <McpScopePanel v-model="mcpScope" :servers="mcpServers" />
          </a-tab-pane>
        </a-tabs>
      </a-spin>
    </template>
  </div>
</template>
