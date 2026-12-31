<script lang="ts" setup>
import type { McpScopeRule, McpServerOption } from '../api';

import { computed, ref } from 'vue';

import { $t } from '@vben/locales';

const props = defineProps<{
  servers: McpServerOption[];
}>();

const rules = defineModel<McpScopeRule[]>({ required: true });
const keyword = ref('');

const ruleMap = computed(
  () => new Map(rules.value.map((rule) => [rule.target, rule])),
);

const servers = computed(() => {
  const entries = new Map(
    props.servers.map((server) => [server.target, server]),
  );
  for (const { target } of rules.value) {
    if (!entries.has(target)) {
      entries.set(target, {
        target,
        label: target,
        endpoint: target,
        enabled: false,
        tools: [],
      });
    }
  }
  return [...entries.values()];
});

const filteredServers = computed(() => {
  const search = keyword.value.trim().toLowerCase();
  return servers.value
    .filter(
      (server) =>
        server.label.toLowerCase().includes(search) ||
        server.endpoint.toLowerCase().includes(search) ||
        server.tools.some((tool) => tool.name.toLowerCase().includes(search)),
    )
    .map((server) => ({ server, rule: ruleMap.value.get(server.target) }));
});

function selectServers(choices: McpServerOption[]) {
  const added = choices
    .filter((server) => !ruleMap.value.has(server.target))
    .map(({ target }) => ({ target, all_tools: false, tools: [] }));
  rules.value = [...rules.value, ...added];
}

function selectAll() {
  selectServers(props.servers.filter((server) => server.enabled));
}

function toggleServer(server: McpServerOption, checked: boolean) {
  if (checked) {
    selectServers([server]);
  } else {
    rules.value = rules.value.filter((rule) => rule.target !== server.target);
  }
}

function toggleAllTools(rule: McpScopeRule, checked: boolean) {
  rule.all_tools = checked;
  if (checked) rule.tools = [];
}

function updateTools(rule: McpScopeRule, values: unknown) {
  if (!Array.isArray(values)) return;
  rule.tools = [
    ...new Set(values.map((value) => String(value).trim()).filter(Boolean)),
  ];
}
</script>

<template>
  <div class="mb-2 flex flex-wrap items-center gap-2">
    <a-input
      v-model:value="keyword"
      allow-clear
      class="min-w-0 flex-1"
      :placeholder="$t('api_key.mcp.search')"
    />
    <a-button size="small" @click="selectAll">
      {{ $t('api_key.mcp.selectAll') }}
    </a-button>
    <a-button size="small" @click="rules = []">
      {{ $t('api_key.mcp.clear') }}
    </a-button>
    <span class="text-sm text-muted-foreground">
      {{ $t('api_key.mcp.selected', [rules.length, servers.length]) }}
    </span>
  </div>

  <a-empty
    v-if="!filteredServers.length"
    :description="$t('api_key.mcp.empty')"
  />
  <div v-else class="max-h-64 space-y-2 overflow-y-auto pr-1">
    <div
      v-for="{ server, rule } in filteredServers"
      :key="server.target"
      class="rounded-md border p-3"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <a-checkbox
            :checked="!!rule"
            @change="(event) => toggleServer(server, !!event.target.checked)"
          >
            {{ server.label }}
          </a-checkbox>
          <code class="text-muted-foreground">{{ server.endpoint }}</code>
          <a-tag v-if="!server.enabled" color="warning">
            {{ $t('api_key.mcp.unlisted') }}
          </a-tag>
        </div>
        <div class="flex items-center gap-3">
          <span class="text-sm text-muted-foreground">
            {{ $t('api_key.mcp.tools', [server.tools.length]) }}
          </span>
          <a-checkbox
            v-if="rule"
            :checked="rule.all_tools"
            @change="(event) => toggleAllTools(rule, !!event.target.checked)"
          >
            {{ $t('api_key.mcp.allTools') }}
          </a-checkbox>
        </div>
      </div>

      <div v-if="rule && !rule.all_tools" class="mt-2 border-t pt-2">
        <template v-if="server.tools.length">
          <div
            class="flex items-center justify-between text-sm text-muted-foreground"
          >
            <span>
              {{
                $t('api_key.mcp.selectedTools', [
                  rule.tools.length,
                  server.tools.length,
                ])
              }}
            </span>
            <a-button type="link" size="small" @click="updateTools(rule, [])">
              {{ $t('api_key.mcp.clearTools') }}
            </a-button>
          </div>
          <a-checkbox-group
            :value="rule.tools"
            class="flex flex-wrap gap-x-4 gap-y-1"
            @change="(values) => updateTools(rule, values)"
          >
            <a-checkbox
              v-for="tool in server.tools"
              :key="tool.name"
              :value="tool.name"
            >
              <code :title="tool.description">{{ tool.name }}</code>
            </a-checkbox>
          </a-checkbox-group>
        </template>
        <a-select
          v-else
          class="w-full"
          mode="tags"
          :value="rule.tools"
          :token-separators="[',', ' ']"
          :placeholder="$t('api_key.mcp.manual')"
          @change="(values) => updateTools(rule, values)"
        />
        <div
          v-if="!rule.tools.length"
          class="mt-1 text-sm text-muted-foreground"
        >
          {{ $t('api_key.mcp.noTools') }}
        </div>
      </div>
    </div>
  </div>
</template>
