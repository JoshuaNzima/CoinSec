// ===================================================================
// Recharts type-safe re-exports
// Replaces the repeated `as any` assertions found in every file
// that uses recharts.
// ===================================================================

import React from 'react';
import {
  LineChart,
  BarChart,
  PieChart,
  Line,
  Bar,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
  RadialBarChart,
  RadialBar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  RadarChart,
  Radar,
  ComposedChart,
  ScatterChart,
  Scatter,
  Label,
  LabelList,
} from 'recharts';

// Re-export with proper component types (avoids `as any` in consumers)
// Using React.ComponentProps<typeof X> to infer props from the component itself
export const LineChartFixed = LineChart as React.ComponentType<React.ComponentProps<typeof LineChart>>;
export const BarChartFixed = BarChart as React.ComponentType<React.ComponentProps<typeof BarChart>>;
export const PieChartFixed = PieChart as React.ComponentType<React.ComponentProps<typeof PieChart>>;
export const AreaChartFixed = AreaChart as React.ComponentType<React.ComponentProps<typeof AreaChart>>;
export const ResponsiveContainerFixed = ResponsiveContainer as React.ComponentType<
  React.ComponentProps<typeof ResponsiveContainer>
>;

// Direct re-exports of everything else
export {
  LineChart,
  BarChart,
  PieChart,
  AreaChart,
  ResponsiveContainer,
  Line,
  Bar,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Area,
  RadialBarChart,
  RadialBar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  RadarChart,
  Radar,
  ComposedChart,
  ScatterChart,
  Scatter,
  Label,
  LabelList,
};
