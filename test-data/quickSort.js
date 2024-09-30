       // Quick Sort Implementation in JavaScript

       // Function: quickSort
       // Inputs: 
       //   - array: An array of numbers to be sorted
       // Outputs: 
       //   - A new array containing the sorted numbers

       function quickSort(array) {
           // 1. Base case: if the array is empty or has one element, return it
           if (array.length <= 1) {
               return array;
           }

           // 2. Select a pivot element from the array (using the last element here)
           const pivot = array[array.length - 1];
           const left = [];   // Elements less than pivot
           const right = [];  // Elements greater than pivot

           // 3. Partition the array into left and right arrays
           for (let i = 0; i < array.length - 1; i++) {
               if (array[i] < pivot) {
                   left.push(array[i]); // Add to left if less than pivot
               } else {
                   right.push(array[i]); // Add to right if greater than pivot
               }
           }

           // 4. Recursively sort left and right arrays, and concatenate with pivot
           return [...quickSort(left), pivot, ...quickSort(right)];
       }
	   
	   const sortedArray = quickSort([5, 3, 8, 4, 2]);
       console.log(sortedArray); // Output: [2, 3, 4, 5, 8]