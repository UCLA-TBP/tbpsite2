import React from 'react';
import { Autocomplete, TextField } from '@mui/material';
import { darkFieldSx } from './reviewSessionUtils';

// A dropdown that closes as soon as you click anywhere else, and that click
// still goes through to what you clicked (a regular MUI Select puts an
// invisible layer over the page that swallows the first click).
//
// options: [{ value, label }]. Set `searchable` to let people type to filter.
function ClickAwaySelect({ label, value, options, onChange, searchable = false, sx }) {
  return (
    <Autocomplete
      options={options}
      value={options.find((o) => o.value === value) || null}
      onChange={(e, option) => option && onChange(option.value)}
      getOptionLabel={(o) => o.label}
      isOptionEqualToValue={(o, v) => o.value === v.value}
      disableClearable
      autoHighlight
      fullWidth
      ListboxProps={{ style: { maxHeight: 300 } }}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          sx={{
            ...darkFieldSx,
            ...(!searchable && { '& input': { cursor: 'pointer', caretColor: 'transparent' } }),
            ...sx,
          }}
          inputProps={{ ...params.inputProps, readOnly: !searchable }}
        />
      )}
    />
  );
}

export default ClickAwaySelect;
