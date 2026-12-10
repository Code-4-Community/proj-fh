import { Flex, RadioGroup } from '@chakra-ui/react';
import { FieldComponentProps } from '../types';
import FieldWrapper from './FieldWrapper';

/**
 * Row of numbered boxes where exactly one can be picked, e.g. "Overall rating of the organization" from 1 to 5.
 * The meaning of each end of the scale (e.g. "1 - Very poor", "5 - Excellent") is shown under the boxes.
 *
 * @param props - The field to render, the chosen number (as a string) and error, and the change handler.
 * @returns The rendered rating scale field.
 */
const RatingScaleField = ({
  field,
  value,
  error,
  onChange,
}: FieldComponentProps<string>) => {
  const { min, max, minLabel, maxLabel } = field.scale ?? {
    min: 1,
    max: 5,
    minLabel: '',
    maxLabel: '',
  };
  const numbers = Array.from({ length: max - min + 1 }, (_, index) =>
    String(min + index),
  );

  return (
    <FieldWrapper field={field} error={error} isGroup>
      <RadioGroup.Root
        name={field.key}
        value={value}
        className="submit-resource-rating-scale"
        onValueChange={(details) => onChange(field.key, details.value ?? '')}
      >
        <Flex className="submit-resource-rating">
          {numbers.map((number) => (
            <RadioGroup.Item
              key={number}
              value={number}
              className="submit-resource-rating-option"
            >
              <RadioGroup.ItemHiddenInput />
              <RadioGroup.ItemText className="submit-resource-rating-number">
                {number}
              </RadioGroup.ItemText>
            </RadioGroup.Item>
          ))}
        </Flex>
        <Flex justify="space-between" className="submit-resource-rating-labels">
          <span>{`${min} - ${minLabel}`}</span>
          <span>{`${max} - ${maxLabel}`}</span>
        </Flex>
      </RadioGroup.Root>
    </FieldWrapper>
  );
};

export default RatingScaleField;
