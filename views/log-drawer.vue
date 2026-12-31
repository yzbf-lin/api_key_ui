<script setup lang="ts">
import type { ApiKeyLogItem, ApiKeyResult } from '../api';

import { computed, ref, watch } from 'vue';

import dayjs from 'dayjs';

import { getApiKeyLogsApi } from '../api';

const props = defineProps<{
  keyRow: ApiKeyResult | null;
  open: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const CATEGORY_META: Record<string, { color: string; label: string }> = {
  api: { color: 'blue', label: 'API' },
  internal_mcp: { color: 'green', label: 'MCP' },
};

const categoryOptions = [
  { label: 'API 接口', value: 'api' },
  { label: 'MCP 调用', value: 'internal_mcp' },
];
const statusOptions = [
  { label: '成功', value: 1 },
  { label: '失败 / 拦截', value: 0 },
];

const loading = ref(false);
const rows = ref<ApiKeyLogItem[]>([]);
const total = ref(0);
const page = ref(1);
const size = ref(20);
const category = ref<string | undefined>(undefined);
const status = ref<number | undefined>(undefined);
const keyword = ref('');

const drawerTitle = computed(() =>
  props.keyRow
    ? `使用日志 - ${props.keyRow.name}（${props.keyRow.key}）`
    : '全部 API Key 使用日志',
);

const pagination = computed(() => ({
  current: page.value,
  pageSize: size.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t: number) => `共 ${t} 条`,
}));

const columns = [
  { key: 'created_time', title: '时间', width: 165 },
  { dataIndex: 'key_name', key: 'key_name', title: '令牌名称', width: 150 },
  { key: 'category', title: '类型', width: 105 },
  { key: 'request', title: '请求路径 / 工具' },
  { key: 'status', title: '结果', width: 95 },
  { key: 'status_code', title: '状态码', width: 80 },
  { key: 'cost_time', title: '耗时', width: 95 },
  { key: 'msg', title: '说明', width: 240 },
];

async function load() {
  loading.value = true;
  try {
    const params: Record<string, any> = { page: page.value, size: size.value };
    if (props.keyRow) params.api_key_id = props.keyRow.id;
    if (category.value) params.category = category.value;
    if (status.value !== undefined) params.status = status.value;
    if (keyword.value.trim()) params.keyword = keyword.value.trim();
    const res = await getApiKeyLogsApi(params);
    rows.value = res.items || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
}

function onSearch() {
  page.value = 1;
  void load();
}

function onTableChange(pag: any) {
  page.value = pag?.current || 1;
  size.value = pag?.pageSize || 20;
  void load();
}

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return;
    page.value = 1;
    category.value = undefined;
    status.value = undefined;
    keyword.value = '';
    void load();
  },
);

function fmtTime(value?: string) {
  return value ? dayjs(value).format('YYYY-MM-DD HH:mm:ss') : '-';
}
</script>

<template>
  <a-drawer
    :open="open"
    :title="drawerTitle"
    width="1080"
    @close="emit('update:open', false)"
  >
    <div class="space-y-3">
      <div class="flex flex-wrap items-center gap-2">
        <a-select
          v-model:value="category"
          allow-clear
          style="width: 150px"
          placeholder="全部类型"
          :options="categoryOptions"
          @change="onSearch"
        />
        <a-select
          v-model:value="status"
          allow-clear
          style="width: 140px"
          placeholder="全部结果"
          :options="statusOptions"
          @change="onSearch"
        />
        <a-input-search
          v-model:value="keyword"
          allow-clear
          style="width: 300px"
          placeholder="搜索名称 / 路径 / 工具名"
          @search="onSearch"
        />
        <a-button @click="load">刷新</a-button>
        <span class="ml-auto font-mono text-xs text-muted-foreground">
          共 {{ total }} 条调用记录
        </span>
      </div>

      <a-table
        size="small"
        row-key="id"
        :columns="columns"
        :data-source="rows"
        :loading="loading"
        :pagination="pagination"
        :scroll="{ x: 1050 }"
        @change="onTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'created_time'">
            <span class="font-mono text-xs">{{ fmtTime(record.created_time) }}</span>
          </template>
          <template v-else-if="column.key === 'category'">
            <a-tag :color="CATEGORY_META[record.category]?.color || 'default'">
              {{ CATEGORY_META[record.category]?.label || record.category }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'request'">
            <div class="font-mono text-xs">
              <span class="font-semibold">{{ record.method }}</span> {{ record.path }}
            </div>
            <div v-if="record.tool_name" class="mt-0.5 text-xs text-muted-foreground">
              工具：<span class="font-mono">{{ record.tool_name }}</span>
            </div>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag v-if="record.status === 1" color="green">成功</a-tag>
            <a-tag v-else-if="record.status_code === 403" color="orange">越权拦截</a-tag>
            <a-tag v-else color="red">失败</a-tag>
          </template>
          <template v-else-if="column.key === 'status_code'">
            <span class="font-mono">{{ record.status_code }}</span>
          </template>
          <template v-else-if="column.key === 'cost_time'">
            <span class="font-mono text-xs">{{ Number(record.cost_time).toFixed(2) }} ms</span>
          </template>
          <template v-else-if="column.key === 'msg'">
            <span class="text-xs" :class="record.status === 1 ? 'text-muted-foreground' : ''" :title="record.msg || ''">
              {{ record.msg || '正常返回' }}
            </span>
          </template>
        </template>
      </a-table>
    </div>
  </a-drawer>
</template>
