import { memo } from 'react';
import { Dimensions } from 'react-native';
import { BarChart } from 'react-native-chart-kit';

type Props = {
  data: Array<{
    label: string;
    total: number;
  }>;
};

const screenWidth = Dimensions.get('window').width;

export const SpendingChart = memo<Props>(({ data }) => {
  if (!data.length) {
    return null;
  }

  const labels = data.map((item) => item.label);
  const totals = data.map((item) => Number(item.total.toFixed(2)));

  return (
    <BarChart
      data={{
        labels,
        datasets: [
          {
            data: totals,
          },
        ],
      }}
      width={screenWidth - 40}
      height={220}
      chartConfig={{
        backgroundGradientFrom: '#ffffff10',
        backgroundGradientFromOpacity: 0,
        backgroundGradientTo: '#ffffff10',
        backgroundGradientToOpacity: 0,
        decimalPlaces: 2,
        color: (opacity = 1) => `rgba(79, 70, 229, ${opacity})`,
        labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
        propsForBackgroundLines: {
          strokeDasharray: '',
          strokeWidth: 0.5,
        },
      }}
      style={{
        borderRadius: 16,
        marginVertical: 12,
      }}
      yAxisLabel="R$ "
      yAxisSuffix=""
      fromZero
      showValuesOnTopOfBars
    />
  );
});
