<script lang="ts">
  import AppShell from './AppShell.svelte';
  import Stack from './Stack.svelte';
  import Grid from './Grid.svelte';
  import Card from './Card.svelte';
  import Button from './Button.svelte';
  import SegmentedControl from './SegmentedControl.svelte';
  import EstimateRow from './EstimateRow.svelte';
  import DecisionPanel from './DecisionPanel.svelte';
  import MeasurementField from './MeasurementField.svelte';
  import Drawer from './Drawer.svelte';
  let infill = $state('Timber palings');
  let width = $state('-1');
  let drawer = $state<Drawer>();
</script>

<AppShell>
  <Stack>
    <h1>Control showcase</h1>
    <Grid>
      <Stack>
        <Card title="Fence infill">
          <Stack>
            <SegmentedControl
              label="Material"
              options={['Timber palings', 'Metal battens']}
              value={infill}
              onchange={(option) => (infill = option)}
            />
            <div class="flex flex-wrap gap-2">
              <Button onclick={() => drawer?.open()}>Settings</Button>
              <Button disabled>Undo</Button>
              <Button variant="primary" loading>Apply</Button>
            </div>
          </Stack>
        </Card>
        <DecisionPanel title="Check the rail count">
          Confirm the number of rails before ordering.
        </DecisionPanel>
      </Stack>
      <Card title="Estimate settings">
        <Stack>
          <EstimateRow label="Post spacing" />
          <EstimateRow label="Rails per bay" value="3" overridden />
          <MeasurementField
            label="Bay width"
            bind:value={width}
            error={/^\d+$/.test(width) && Number(width) > 0
              ? undefined
              : 'Enter a positive whole number.'}
          />
        </Stack>
      </Card>
    </Grid>
  </Stack>
  <Drawer title="Settings" bind:this={drawer}>
    <EstimateRow label="Material" value={infill} />
  </Drawer>
</AppShell>
