<script setup lang="ts">
import type { McpScopeRule, McpServerOption } from '../api';

import { computed, ref } from 'vue';

const props = defineProps<{
  servers: McpServerOption[];
}>();

const rules = defineModel<McpScopeRule[]>({ required: true });
const keyword = ref('');

const filteredServers = computed(() => {
  const kw = keyword.value.trim().toLowerCase();
  if (!kw) return props.servers;
  return props.servers.filter(
    (s) =>
      s.label.toLowerCase().includes(kw) ||
      s.endpoint.toLowerCase().includes(kw) ||
      s.tools.some((t) => t.name.toLowerCase().includes(kw)),
  );
});

function getRule(target: string) {
  return rules.value.find((r) => r.target === target);
}

function isChecked(target: string) {
  return Boolean(getRule(target));
}

function toggleServer(server: McpServerOption, checked: boolean) {
  if (!checked) {
    rules.value = rules.value.filter((r) => r.target !== server.target);
    return;
  }
  if (!isChecked(server.target)) {
    rules.value = [
      ...rules.value,
      {
        target: server.target,
        all_tools: true,
        tools: [],
      },
    ];
  }
}

function toggleAllTools(server: McpServerOption, allTools: boolean) {
  const rule = getRule(server.target);
  if (!rule) return;
  rule.all_tools = allTools;
  rule.tools = allTools
    ? []
    : (rule.tools.length > 0
      ? [...rule.tools]
      : server.tools.map((t) => t.name));
}

function updateTools(target: string, values: unknown[]) {
  const rule = getRule(target);
  if (!rule) return;
  rule.tools = values.map(String);
}

function enableAll() {
  rules.value = props.servers.map((s) => ({
    target: s.target,
    all_tools: true,
    tools: [],
  }));
}

function clearAll() {
  rules.value = [];
}
</script>

<template>
  <div class="space-y-2">
    <div class="flex flex-wrap items-center gap-2">
      <a-input
        v-model:value="keyword"
        allow-clear
        class="min-w-0 flex-1"
        placeholder="搜索 MCP 服务 / 端点 / 工具名"
      />
      <a-button size="small" @click="enableAll">全部启用</a-button>
      <a-button size="small" @click="clearAll">清空</a-button>
      <span class="text-xs text-muted-foreground">
        已启用 {{ rules.length }} / {{ servers.length }} 个服务
      </span>
    </div>

    <a-empty
      v-if="filteredServers.length === 0"
      class="py-6"
      description="没有匹配的 MCP 服务"
    />
    <div v-else class="max-h-64 space-y-2 overflow-y-auto pr-1">
      <div
        v-for="s in filteredServers"
        :key="s.target"
        class="rounded-md border border-gray-200 p-2.5 dark:border-gray-700"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex min-w-0 flex-wrap items-center gap-2">
            <a-checkbox
              :checked="isChecked(s.target)"
              @change="(e: any) => toggleServer(s, e.target.checked)"
            >
              <span class="text-sm font-medium">{{ s.label }}</span>
            </a-checkbox>
            <code class="font-mono text-xs text-muted-foreground">
              {{ s.endpoint }}
            </code>
            <a-tag v-if="!s.enabled" color="red" class="mb-0">已停用</a-tag>
          </div>
          <div class="flex items-center gap-3 text-xs">
            <span class="text-muted-foreground">{{ s.tools.length }} 个工具</span>
            <a-checkbox
              v-if="isChecked(s.target)"
              :checked="getRule(s.target)?.all_tools"
              :disabled="s.tools.length === 0"
              @change="(e: any) => toggleAllTools(s, e.target.checked)"
            >
              全部工具
            </a-checkbox>
          </div>
        </div>

        <div
          v-if="isChecked(s.target) && !getRule(s.target)?.all_tools"
          class="mt-2 border-t border-gray-100 pt-2 dark:border-gray-800"
        >
          <div
            v-if="s.tools.length > 0"
            class="mb-1 flex items-center justify-between text-xs text-muted-foreground"
          >
            <span>
              已选 {{ getRule(s.target)?.tools.length || 0 }} / {{ s.tools.length }} 个工具
            </span>
            <a-button
              type="link"
              size="small"
              class="h-auto !p-0"
              @click="updateTools(s.target, [])"
            >
              清空工具
            </a-button>
          </div>
          <div v-if="s.tools.length === 0" class="space-y-1">
            <a-select
              mode="tags"
              :value="getRule(s.target)?.tools"
              :token-separators="[',', ' ']"
              placeholder="输入允许的工具名后回车添加（可多个）"
              @change="(vals: any) => updateTools(s.target, vals)"
            />
            <div class="text-xs text-muted-foreground">
              未自动获取到该服务的工具清单：请手动填写允许的工具名；留空表示不允许任何
              tools/call。
            </div>
          </div>
          <template v-else>
            <a-checkbox-group
              :value="getRule(s.target)?.tools"
              class="flex flex-wrap gap-x-4 gap-y-1"
              @change="(vals: any[]) => updateTools(s.target, vals)"
            >
              <a-checkbox v-for="t in s.tools" :key="t.name" :value="t.name">
                <span class="font-mono text-xs" :title="t.description">
                  {{ t.name }}
                </span>
              </a-checkbox>
            </a-checkbox-group>
            <div
              v-if="(getRule(s.target)?.tools.length ?? 0) === 0"
              class="mt-1 text-xs text-orange-500"
            >
              当前未勾选任何工具：连接握手可用，但所有 tools/call 调用都会被拒绝。
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>
