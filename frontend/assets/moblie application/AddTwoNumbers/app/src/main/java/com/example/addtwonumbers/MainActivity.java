package com.example.addtwonumbers;

import android.os.Bundle;
import android.widget.Button;
import android.widget.EditText;
import android.widget.TextView;
import androidx.appcompat.app.AppCompatActivity;

public class MainActivity extends AppCompatActivity {
    EditText num1, num2;
    Button btnAdd;
    TextView txtResult;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        num1 = findViewById(R.id.num1);
        num2 = findViewById(R.id.num2);
        btnAdd = findViewById(R.id.btnAdd);
        txtResult = findViewById(R.id.txtResult);

        btnAdd.setOnClickListener(v -> {
            String a = num1.getText().toString().trim();
            String b = num2.getText().toString().trim();

            if (a.isEmpty() || b.isEmpty()) {
                txtResult.setText("Please enter both numbers");
                return;
            }

            double sum = Double.parseDouble(a) + Double.parseDouble(b);
            txtResult.setText("Result: " + sum);
        });
    }
}
